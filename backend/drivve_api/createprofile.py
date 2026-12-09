import base64
from html import escape
from datetime import datetime, timedelta, timezone

import os
import secrets
import logging
import string
from typing import Dict, Optional
import uuid

from pydantic import BaseModel, EmailStr
from models import User, UserStatus, Vehicle, MatchingPreferenceUser, Ride, RideFeedback
from database import get_db
from sqlalchemy.orm import Session
from fastapi import Depends, HTTPException, APIRouter
from dotenv import load_dotenv
load_dotenv()
from utils.jwt_helper import (
    create_access_token,
    create_refresh_token
)
from user_id_generator import generate_user_id

router = APIRouter()
logger = logging.getLogger(__name__)

# Supabase Storage Configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

import requests

def upload_to_supabase(file_bytes, file_path):
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise RuntimeError("Supabase Storage configuration missing")
    url = f"{SUPABASE_URL}/storage/v1/object/drivve/{file_path}?upsert=true"
    headers = {"Authorization": f"Bearer {SUPABASE_KEY}", "apikey": SUPABASE_KEY, "Content-Type": "image/jpeg"}
    response = requests.put(url, headers=headers, data=file_bytes, timeout=30)
    if response.status_code not in [200, 201]:
        raise Exception(f"Upload failed: {response.text}")
    return f"{SUPABASE_URL}/storage/v1/object/public/drivve/{file_path}"

# ================= EMAIL OTP WITH RESEND =================

class EmailOTPRequest(BaseModel):
    email: EmailStr
    first_name: Optional[str] = None  # User's first name for personalization

class EmailOTPVerify(BaseModel):
    email: EmailStr
    otp: str

email_otp_store: Dict[str, Dict] = {}


def generate_otp():
    """Generate a 6-digit OTP"""
    return ''.join((secrets.choice(string.digits) for _ in range(6)))

def get_otp_email_html(first_name: str, otp: str, expiry_minutes: int = 2) -> str:

    return f"""
    <html>
        <body style="
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f5f5f5;
        ">

            <div style="
                max-width: 600px;
                margin: 0 auto;
                background: white;
                padding: 30px;
            ">

                <!-- Email Content -->

                <p style="
                    font-size: 15px;
                    color: #333;
                    margin-bottom: 20px;
                ">
                    Hey {escape(first_name or 'there')},
                </p>

                <p style="
                    font-size: 15px;
                    color: #333;
                    margin-bottom: 20px;
                ">
                    Your verification code is
                    <strong style="
                        font-size: 24px;
                        letter-spacing: 3px;
                    ">
                        {otp}
                    </strong>.
                </p>

                <p style="
                    font-size: 15px;
                    color: #333;
                    margin-bottom: 20px;
                ">
                    This OTP is valid for
                    <strong>{expiry_minutes} minutes</strong>.
                    Do not share this code with anyone.
                </p>

                <p style="
                    font-size: 15px;
                    color: #333;
                    margin-bottom: 25px;
                ">
                    If you did not request this code,
                    please ignore this email or contact us at
                    <a href="mailto:support@drivve.in">
                        support@drivve.in
                    </a>.
                </p>

                <p style="
                    font-size: 15px;
                    color: #333;
                    margin-top: 30px;
                    margin-bottom: 40px;
                ">
                    Best regards,<br>
                    <strong>Team Drivve</strong>
                </p>

                <!-- Logo at Bottom -->

                <div style="
                    text-align: center;
                    border-top: 1px solid #e5e5e5;
                    padding-top: 20px;
                    margin-top: 20px;
                ">

                    <img
                        src="https://drivvestorage.blob.core.windows.net/drivvestorage/adaptive-icon.png"
                        alt="Drivve Logo"
                        style="
                            max-height: 60px;
                            opacity: 0.9;
                        "
                    />

                </div>

            </div>

        </body>
    </html>
    """


def send_email_via_resend(to_email: str, subject: str, html_content: str) -> bool:
    """Send email using the Resend HTTP API."""
    api_key = os.getenv("RESEND_API_KEY")
    sender = os.getenv("EMAIL_FROM")
    if not api_key or not sender:
        logger.error("Email provider configuration missing")
        return False
    try:
        response = requests.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"from": sender, "to": [to_email],
                  "subject": subject, "html": html_content},
            timeout=20,
        )
        if not response.ok:
            logger.error("Email delivery failed: HTTP %s", response.status_code)
            return False
        return True
    except requests.RequestException:
        logger.exception("Email delivery request failed")
        return False


@router.post("/auth/send-email-otp")
async def send_email_otp(request: EmailOTPRequest):
    """
    Send OTP to user's email using Resend
    """
    try:
        # Generate OTP
        otp = generate_otp()
        
        # OTP expires in 2 minutes (as per requirement)
        expiry_minutes = 2
        
        # Store OTP in memory
        email_otp_store[request.email] = {
            "otp": otp,
            "expires": datetime.now(timezone.utc) + timedelta(minutes=expiry_minutes)
        }
        
        # Generate email HTML with exact format
        html_content = get_otp_email_html(
            first_name=request.first_name,
            otp=otp,
            expiry_minutes=expiry_minutes
        )
        
        # Send email via Resend
        success = send_email_via_resend(
            to_email=request.email,
            subject="Your Drivve One-Time Password (OTP)",
            html_content=html_content
        )
        
        if not success:
            email_otp_store.pop(request.email, None)
            raise HTTPException(
                status_code=500,
                detail="Failed to send OTP email. Please try again."
            )
        
        return {
            "success": True,
            "message": "OTP sent successfully to your email"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in send_email_otp: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to send OTP: {str(e)}"
        )


@router.post("/auth/verify-email-otp")
async def verify_email_otp(request: EmailOTPVerify):
    """
    Verify the OTP sent to user's email
    """
    data = email_otp_store.get(request.email)

    if not data:
        raise HTTPException(
            status_code=400,
            detail="OTP not found or already used"
        )

    if datetime.now(timezone.utc) > data["expires"]:
        del email_otp_store[request.email]
        raise HTTPException(
            status_code=400,
            detail="OTP expired"
        )

    if data["otp"] != request.otp:
        raise HTTPException(
            status_code=400,
            detail="Invalid OTP"
        )

    # Clear OTP after successful verification
    del email_otp_store[request.email]

    return {
        "success": True,
        "message": "Email verified successfully"
    }


# ================= CREATE PROFILE =================

@router.post("/api/v1/users/create")
async def create_user_profile(profile_data: dict, db: Session = Depends(get_db)):
    try:
        phone_number = profile_data.get("phone_number")
        first_name = profile_data.get("first_name")
        last_name = profile_data.get("last_name")

        if not phone_number or not first_name:
            raise HTTPException(400, "Phone number and first name required")

        user = db.query(User).filter(
            User.phone_number == phone_number
        ).first()

        if not user:
            user = User(
                phone_number=phone_number,
                country_code=profile_data.get("country_code", "+91"),
                is_phone_verified=True,
                status=UserStatus.PENDING,
                profile_completed=False
            )
            db.add(user)

        # ================= IMAGE / AVATAR =================

        avatar_name = profile_data.get("avatar")
        base64_image = profile_data.get("profile_image")

        # 🔥 PRIORITY: IMAGE > AVATAR
        if base64_image:
            try:
                if "base64," in base64_image:
                    base64_image = base64_image.split("base64,")[1]

                missing_padding = len(base64_image) % 4
                if missing_padding:
                    base64_image += "=" * (4 - missing_padding)

                image_bytes = base64.b64decode(base64_image)

                filename = f"{uuid.uuid4()}.jpg"
                file_path = f"profile/{filename}"

                # Upload to Supabase
                image_url = upload_to_supabase(image_bytes, file_path)
                user.profile_picture = image_url

            except Exception as e:
                raise HTTPException(500, f"Image upload failed: {str(e)}")

        elif avatar_name:
            # Use pre-existing avatar from Supabase
            user.profile_picture = (
                f"{SUPABASE_URL}/storage/v1/object/public/drivve/avatars/{avatar_name}"
            )
        else:
            user.profile_picture = None

        # ================= OTHER FIELDS =================

        user.user_id = generate_user_id(first_name, last_name, phone_number)
        user.first_name = first_name
        user.last_name = last_name
        user.full_name = f"{first_name} {last_name or ''}".strip()
        user.email = profile_data.get("email")
        user.email_verified = profile_data.get("email_verified", False)

        dob = profile_data.get("date_of_birth")
        if dob:
            user.date_of_birth = datetime.strptime(dob, "%Y-%m-%d").date()

        user.gender = profile_data.get("gender")
        user.state = profile_data.get("state")
        user.city = profile_data.get("city")
        user.referral_code = profile_data.get("referral_code")

        user.profile_completed = True
        user.status = UserStatus.ACTIVE
        user.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(user)
        
        access_token = create_access_token(user.id)
        refresh_token = create_refresh_token(user.id)
        
        return {
            "success": True,
            "message": "Profile created successfully ✅",
            "user_id": user.user_id,
            "profile_picture": user.profile_picture,
            "accessToken": access_token,
            "refreshToken": refresh_token,
            "user": {
                "id": user.id,
                "user_id": user.user_id,
                "phone_number": user.phone_number,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
            }
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))
    
    
# ================= ADMIN - GET ALL USERS =================

@router.get("/api/v1/admin/users/list")
async def get_all_users(db: Session = Depends(get_db)):
    """Get all users for admin filter dropdown"""
    try:
        users = db.query(User).filter(
            User.status == UserStatus.ACTIVE,
            User.profile_completed == True
        ).all()
        
        users_data = []
        for user in users:
            users_data.append({
                "user_id": user.user_id,
                "name": user.full_name or f"{user.first_name} {user.last_name or ''}".strip(),
                "phone": user.phone_number,
                "email": user.email or ""
            })
        
        return {
            "success": True,
            "users": users_data
        }
    except Exception as e:
        print(f"❌ Error in get_all_users: {str(e)}")
        raise HTTPException(500, str(e))
    
    
@router.get("/api/v1/users/profile-public")
async def get_public_profile(
    phone_number: Optional[str] = None,
    user_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get public profile information for a user
    """
    try:
        # Find the user
        user = None
        if user_id:
            user = db.query(User).filter(User.user_id == user_id).first()
        elif phone_number:
            user = db.query(User).filter(User.phone_number == phone_number).first()
        else:
            raise HTTPException(400, "Either phone_number or user_id is required")
        
        if not user:
            raise HTTPException(404, "User not found")
        
        # 1. Get vehicle info
        vehicle = db.query(Vehicle).filter(
            Vehicle.phone_number == user.phone_number
        ).order_by(Vehicle.created_at.desc()).first()
        
        vehicle_data = None
        if vehicle:
            photos = []
            if vehicle.notes and vehicle.notes.startswith('{"photos":'):
                try:
                    import json
                    photos_data = json.loads(vehicle.notes)
                    photos = photos_data.get('photos', [])
                except:
                    photos = [vehicle.photo_url] if vehicle.photo_url else []
            else:
                photos = [vehicle.photo_url] if vehicle.photo_url else []
            
            vehicle_data = {
                "id": vehicle.id,
                "vehicle_type": vehicle.vehicle_type,
                "body_type": vehicle.body_type,
                "fuel_type": vehicle.fuel_type,
                "make": vehicle.make,
                "model": vehicle.model,
                "year": vehicle.year,
                "registration_number": vehicle.registration_number,
                "color": vehicle.color,
                "max_seats": vehicle.max_seats,
                "photo_url": vehicle.photo_url,
                "photos": photos,
                "type": vehicle.vehicle_type
            }
        
        # 2. Get travel preferences
        preferences = db.query(MatchingPreferenceUser).filter(
            MatchingPreferenceUser.phone_number == user.phone_number
        ).all()
        
        # Initialize default travel preferences
        travel_preferences = {
            "music": True,
            "ac": True,
            "pets": False,
            "smoking": False
        }
        
        # Override with actual user preferences
        for pref in preferences:
            key = pref.preference_key
            value = pref.value
            
            if isinstance(value, dict):
                travel_preferences[key] = value.get('value', travel_preferences.get(key, False))
            elif isinstance(value, list) and len(value) > 0:
                if isinstance(value[0], dict):
                    travel_preferences[key] = value[0].get('value', travel_preferences.get(key, False))
                else:
                    travel_preferences[key] = value[0] if value[0] is not None else travel_preferences.get(key, False)
            elif isinstance(value, bool):
                travel_preferences[key] = value
            else:
                travel_preferences[key] = bool(value) if value is not None else travel_preferences.get(key, False)
        
        # 3. Calculate statistics
        completed_rides_as_driver = db.query(Ride).filter(
            Ride.phone_number == user.phone_number,
            Ride.status == "completed"
        ).count()
        
        cancelled_rides = db.query(Ride).filter(
            Ride.phone_number == user.phone_number,
            Ride.status == "cancelled"
        ).count()
        
        on_time_rate = 98
        response_rate = 95
        
        # 4. Get reviews
        reviews_data = []
        total_rating_sum = 0
        total_ratings_count = 0
        
        feedback_received = db.query(RideFeedback).filter(
            RideFeedback.feedback_for_user_id == user.id,
            RideFeedback.rating.isnot(None)
        ).order_by(RideFeedback.created_at.desc()).limit(10).all()
        
        for feedback in feedback_received:
            reviewer = db.query(User).filter(User.id == feedback.feedback_by_user_id).first()
            
            total_rating_sum += feedback.rating
            total_ratings_count += 1
            
            reviews_data.append({
                "rating": feedback.rating,
                "comment": feedback.comment,
                "reviewer_name": reviewer.full_name if reviewer else "Anonymous",
                "reviewer_photo": reviewer.profile_picture if reviewer else None,
                "date": feedback.created_at.isoformat() if feedback.created_at else None,
                "route": None
            })
        
        avg_rating = total_rating_sum / total_ratings_count if total_ratings_count > 0 else 5.0
        
        # 5. Prepare profile response
        profile_data = {
            "user_id": user.user_id,
            "phone_number": user.phone_number,
            "full_name": user.full_name,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "profile_picture": user.profile_picture,
            "email": user.email,
            "bio": user.bio or "I am happy to share the ride. Lets Drivve!",
            "about": user.bio or "I am happy to share the ride. Lets Drivve!",
            "avg_rating": avg_rating,
            "total_ratings": total_ratings_count,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "vehicle": vehicle_data,
            "travel_preferences": travel_preferences,
            "stats": {
                "posted_rides": completed_rides_as_driver,
                "cancelled_rides": cancelled_rides,
                "on_time_rate": on_time_rate,
                "response_rate": response_rate
            },
            "reviews": reviews_data,
            "profile_completed": user.profile_completed,
        }
        
        return {
            "success": True,
            "user": profile_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in get_public_profile: {str(e)}")
        raise HTTPException(500, f"Failed to fetch profile: {str(e)}")
