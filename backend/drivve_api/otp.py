# from datetime import UTC, datetime, timedelta, timezone
# import random
# import os

# import jwt

# from drivve_api.createnotification import create_notification
# from models import AccountDeactivation, NotificationType, OTPVerification, User, UserDevice, UserStatus
# from database import get_db
# from sqlalchemy.orm import Session
# from fastapi import Depends, HTTPException
# from fastapi import APIRouter
# from utils.jwt_helper import (
#     create_access_token,
#     create_refresh_token,
#     decode_token
# )

# try:
#     from configapp.firebase_admin import init_firebase_admin, verify_firebase_token
#     init_firebase_admin()
# except Exception as e:
#     print("Firebase Admin not available:", e)
#     def verify_firebase_token(t):
#         return {"uid": "dev-uid", "phone_number": None}

# ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
# FREE_SMS = os.getenv("FREE_SMS", "n").lower() == "y"

# router = APIRouter()


# def generate_otp() -> str:
#     """Generate a random 6-digit OTP."""
#     return str(random.randint(100000, 999999))


# @router.post("/api/send-otp")
# async def send_otp_endpoint(phone_data: dict, db: Session = Depends(get_db)):
#     try:
#         phone_number = normalize_phone(phone_data.get("phone_number"))
#         if not phone_number:
#             raise HTTPException(status_code=400, detail="Phone number required")

#         # Invalidate old OTPs
#         db.query(OTPVerification).filter(
#             OTPVerification.phone_number == phone_number,
#             OTPVerification.is_verified.is_(False)
#         ).update({"is_verified": True})

#         otp_code = generate_otp()
#         expires_at = datetime.now(UTC) + timedelta(minutes=10)

#         otp_entry = OTPVerification(
#             phone_number=phone_number,
#             otp_code=otp_code,
#             expires_at=expires_at,
#             is_verified=False,
#             created_at=datetime.now(timezone.utc)
#         )

#         db.add(otp_entry)
#         db.commit()
#         db.refresh(otp_entry)

#         print("✅ OTP SAVED IN DB")
#         print("📞 Phone:", phone_number)
#         print("⏳ Expires", expires_at.isoformat())

#         # SMS DELIVERY
#         sms_sent = False
#         if FREE_SMS:
#             try:
#                 import requests as _requests
#                 fast2sms_key = os.getenv("FAST2SMS_API_KEY", "")
#                 if fast2sms_key:
#                     resp = _requests.get(
#                         "https://www.fast2sms.com/dev/bulkV2",
#                         params={
#                             "authorization": fast2sms_key,
#                             "route": "q",
#                             "message": f"Your OTP is {otp_code}. Valid for 10 minutes.",
#                             "numbers": phone_number.lstrip("+"),
#                         },
#                         timeout=10,
#                     )
#                     result = resp.json()
#                     sms_sent = bool(result.get("return"))
#                 else:
#                     resp = _requests.post(
#                         "https://textbelt.com/text",
#                         data={
#                             "phone": phone_number,
#                             "message": f"Your OTP is {otp_code}. Valid for 10 minutes.",
#                             "key": "textbelt",
#                         },
#                         timeout=10,
#                     )
#                     result = resp.json()
#                     sms_sent = bool(result.get("success"))
#                 print("FREE SMS RESULT:", result)
#             except Exception as e:
#                 print("❌ FREE SMS ERROR:", str(e))
#                 sms_sent = False
#         else:
#             print("⚠️ SMS delivery disabled - OTP exposed in development response")

#         # Production: require SMS delivery, never expose OTP
#         if ENVIRONMENT == "production":
#             if not sms_sent:
#                 raise HTTPException(
#                     status_code=503,
#                     detail="SMS delivery unavailable. OTP cannot be delivered."
#                 )
#             return {
#                 "success": True,
#                 "phone_number": phone_number,
#                 "expires_at": expires_at.isoformat(),
#             }

#         # Development: expose OTP for testing when SMS is unavailable
#         return {
#             "success": True,
#             "phone_number": phone_number,
#             "expires_at": expires_at.isoformat(),
#             "otp": otp_code  # Development only - never expose in production
#         }

#     except HTTPException:
#         raise
#     except Exception as e:
#         db.rollback()
#         print("❌ SEND OTP ERROR:", str(e))
#         raise HTTPException(status_code=500, detail=str(e))


# def normalize_phone(phone: str) -> str:
#     phone = phone.replace(" ", "").replace("-", "")
#     if phone.startswith("+"):
#         return phone
#     if phone.startswith("91") and len(phone) == 12:
#         return f"+{phone}"
#     return f"+91{phone}"


# @router.post("/api/verify-otp")
# def verify_otp(payload: dict, db: Session = Depends(get_db)):
#     phone = normalize_phone(payload.get("phone_number"))
#     otp_code = payload.get("otp_code")
#     firebase_id_token = payload.get("firebase_id_token")

#     if not phone:
#         raise HTTPException(400, "Phone number required")

#     device_name = payload.get("device_name")
#     device_type = payload.get("device_type")

#     now = datetime.now(timezone.utc)

#     print("🔍 VERIFY PAYLOAD:", payload)
#     print("📞 Phone:", phone)
#     print("🔢 OTP:", otp_code)
#     print("🔥 Firebase Token present:", bool(firebase_id_token))
#     print("⏰ Now:", now.isoformat())

#     # ── Firebase ID Token verification (preferred) ──
#     if firebase_id_token:

#         print("🔥 FIREBASE TOKEN RECEIVED")

#         try:

#             decoded = verify_firebase_token(
#                 firebase_id_token
#             )

#             print("✅ FIREBASE VERIFIED")
#             print("📱 Firebase phone:",
#                 decoded.get("phone_number"))
#             print("🆔 Firebase uid:",
#                 decoded.get("uid"))

#             token_phone = decoded.get(
#                 "phone_number"
#             )

#             if (
#                 token_phone and
#                 normalize_phone(token_phone) != phone
#             ):

#                 print("❌ PHONE MISMATCH")
#                 print("REQUEST:", phone)
#                 print("TOKEN:", token_phone)

#                 raise HTTPException(
#                     400,
#                     "Phone mismatch"
#                 )

#         except Exception as e:

#             print("❌ FIREBASE VERIFY ERROR")
#             print("ERROR TYPE:", type(e))
#             print("ERROR:", str(e))

#             raise HTTPException(
#                 401,
#                 str(e)
#             )
#     # ── Legacy OTP verification (fallback) ──
#     elif otp_code:
#         otp = db.query(OTPVerification).filter(
#             OTPVerification.phone_number == phone,
#             OTPVerification.otp_code == otp_code,
#             OTPVerification.is_verified.is_(False),
#             OTPVerification.expires_at > now
#         ).order_by(OTPVerification.created_at.desc()).first()

#         if not otp:
#             raise HTTPException(400, "Invalid or expired OTP")

#         otp.is_verified = True
#         db.commit()
#         db.refresh(otp)
#     else:
#         raise HTTPException(400, "OTP code or firebase_id_token required")

#     # ✅ update user if exists
#     # =========================================
#     # FIND OR CREATE USER
#     # =========================================

#     user = db.query(User).filter(
#         User.phone_number == phone
#     ).first()

#     is_new_user = False

#     # NEW USER
#     if not user:

#         is_new_user = True

#         user = User(
#             phone_number=phone,
#             is_phone_verified=True,
#             profile_completed=False,
#             status=UserStatus.PENDING,
#             created_at=datetime.now(timezone.utc),
#             updated_at=datetime.now(timezone.utc)
#         )

#         db.add(user)
#         db.commit()
#         db.refresh(user)

#     # EXISTING USER
#     else:

#         user.is_phone_verified = True
#         user.status = UserStatus.ACTIVE
#         user.updated_at = datetime.now(timezone.utc)

#         db.commit()
#         db.refresh(user)

#     # =========================================
#     # GENERATE TOKENS FOR ALL USERS
#     # =========================================

#     access_token = create_access_token(
#         user.id
#     )

#     refresh_token = create_refresh_token(
#         user.id
#     )
       
#     # ✅ register device
#     if device_name and device_type:
#         db.query(UserDevice).filter(
#             UserDevice.phone_number == phone
#         ).update({UserDevice.is_current: False})

#         device = db.query(UserDevice).filter_by(
#             phone_number=phone,
#             device_name=device_name,
#             device_type=device_type
#         ).first()

#         if device:
#             device.is_current = True
#             device.last_active = datetime.now(timezone.utc)
#         else:
#             device = UserDevice(
#                 phone_number=phone,
#                 device_name=device_name,
#                 device_type=device_type,
#                 is_current=True,
#                 last_active=datetime.now(timezone.utc)
#             )
#             db.add(device)

#         db.commit()

#     print("✅ OTP VERIFIED")
#     print("📱 Device:", device_name, device_type)
#     return {
#         "success": True,
#         "message": "OTP verified successfully",

#         "user": {
#             "id": user.id if user else None,
#             "first_name": user.first_name if user else None,
#             "phone_number": user.phone_number if user else phone,
#         },

#         "accessToken": access_token if user else None,
#         "refreshToken": refresh_token if user else None,

#         "is_new_user": is_new_user
#     }


# @router.post("/api/v1/users/check")
# def check_user_exists(user_check: dict, db: Session = Depends(get_db)):
#     try:
#         phone_number = user_check.get("phone_number")

#         if not phone_number:
#             raise HTTPException(status_code=400, detail="Phone number required")

#         clean_phone = phone_number.replace("+91", "").replace("+", "")

#         user = db.query(User).filter(
#             (User.phone_number == phone_number) |
#             (User.phone_number == clean_phone) |
#             (User.phone_number == f"+91{clean_phone}")
#         ).first()

#         if not user or not user.profile_completed:
#             return {"exists": False, "user_data": None}

#         # Check deactivation
#         deactivation = db.query(AccountDeactivation).filter(
#             AccountDeactivation.phone_number == user.phone_number,
#             AccountDeactivation.is_deactivated == True
#         ).first()

#         if deactivation:
#             days_passed = (datetime.now(timezone.utc) - deactivation.created_at).days

#             if days_passed >= 30:
#                 return {
#                     "exists": False,
#                     "blocked": True,
#                     "message": "Account permanently deleted after 30 days"
#                 }

#             user.status = UserStatus.ACTIVE
#             user.updated_at = datetime.now(timezone.utc)
#             db.delete(deactivation)
#             db.commit()

#         return {
#             "exists": True,
#             "user_data": {
#                 "id": user.id,
#                 "user_id": user.user_id,
#                 "first_name": user.first_name,
#                 "last_name": user.last_name,
#                 "email": user.email,
#                 "profile_picture": user.profile_picture,
#                 "phone_number": user.phone_number,
#                 "profile_completed": user.profile_completed,
#                 "status": user.status.value if user.status else "active"
#             }
#         }

#     except Exception as e:
#         print("❌ USERS CHECK ERROR:", str(e))
#         raise HTTPException(status_code=500, detail="User check failed")
# @router.post("/auth/refresh")
# def refresh_token(
#     payload: dict,
#     db: Session = Depends(get_db)
# ):

#     refresh_token = payload.get("refreshToken")

#     print("🔄 REFRESH TOKEN PAYLOAD:", payload)

#     if not refresh_token:
#         raise HTTPException(
#             401,
#             "No refresh token"
#         )

#     # =========================================
#     # TRY NORMAL BACKEND JWT FIRST
#     # =========================================
#     decoded = decode_token(refresh_token)

#     # =========================================
#     # IF FAILED → TRY FIREBASE TOKEN
#     # =========================================
#     if not decoded:

#         try:

#             firebase_payload = jwt.decode(
#                 refresh_token,
#                 options={"verify_signature": False}
#             )

#             print("🔥 FIREBASE TOKEN DETECTED")

#             phone_number = firebase_payload.get(
#                 "phone_number"
#             )

#             if not phone_number:
#                 raise HTTPException(
#                     401,
#                     "Invalid Firebase token"
#                 )

#             user = db.query(User).filter(
#                 User.phone_number == phone_number
#             ).first()

#             if not user:
#                 raise HTTPException(
#                     401,
#                     "User not found"
#                 )

#             new_access_token = create_access_token(
#                 user.id
#             )

#             new_refresh_token = create_refresh_token(
#                 user.id
#             )

#             print("✅ Converted Firebase token to backend session")

#             return {
#                 "success": True,
#                 "accessToken": new_access_token,
#                 "refreshToken": new_refresh_token
#             }

#         except Exception as e:

#             print("❌ FIREBASE FALLBACK FAILED:", str(e))

#             raise HTTPException(
#                 401,
#                 "Invalid refresh token"
#             )

#     # =========================================
#     # NORMAL BACKEND JWT FLOW
#     # =========================================
#     print("✅ REFRESH TOKEN DECODED:", decoded)

#     if decoded["type"] != "refresh":

#         raise HTTPException(
#             401,
#             "Wrong token type"
#         )

#     new_access_token = create_access_token(
#         decoded["user_id"]
#     )

#     print("✅ NEW ACCESS TOKEN CREATED")

#     return {
#         "success": True,
#         "accessToken": new_access_token,
#         "refreshToken": refresh_token
#     }
from datetime import datetime, timedelta, timezone
import os
import re
import logging
import requests
from models import AccountDeactivation, User, UserDevice, UserStatus
from database import get_db
from sqlalchemy.orm import Session
from fastapi import Depends, HTTPException, APIRouter
from utils.jwt_helper import create_access_token, create_refresh_token, decode_token

router = APIRouter()
logger = logging.getLogger(__name__)


def normalize_phone(phone: str) -> str:
    if not isinstance(phone, str):
        raise HTTPException(400, "Phone number required")
    phone = re.sub(r"[\s-]", "", phone)
    if not re.fullmatch(r"(?:\+91|91)?[6-9][0-9]{9}", phone):
        raise HTTPException(400, "Enter a valid Indian mobile number")
    return "+91" + phone[-10:]


def fast2sms_call(action, payload):
    key = os.getenv("FAST2SMS_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "WhatsApp OTP is not configured")
    try:
        response = requests.post(
            f"https://www.fast2sms.com/dev/otp/{action}",
            headers={"Authorization": key, "Accept": "application/json"},
            json=payload, timeout=15,
        )
        result = response.json()
    except (requests.RequestException, ValueError):
        logger.warning("Fast2SMS %s request failed", action)
        raise HTTPException(503, "WhatsApp OTP service unavailable")
    if not isinstance(result, dict):
        raise HTTPException(503, "Invalid OTP provider response")
    if response.ok and result.get("return") is True:
        return result
    logger.warning("Fast2SMS %s rejected: HTTP %s, provider code %s", action, response.status_code, result.get("status_code"))
    if action == "verify" and str(result.get("status_code", response.status_code)) in {"400", "404"}:
        raise HTTPException(400, "Invalid, expired or exhausted OTP")
    if response.status_code == 429 or str(result.get("status_code")) == "429":
        raise HTTPException(429, "Too many OTP requests. Try again later.")
    raise HTTPException(503, "WhatsApp OTP service rejected the request")


@router.post("/api/send-otp")
def send_otp_endpoint(phone_data: dict, db: Session = Depends(get_db)):
    phone = normalize_phone(phone_data.get("phone_number"))
    otp_id = os.getenv("FAST2SMS_OTP_ID", "").strip()
    if not otp_id:
        raise HTTPException(503, "WhatsApp OTP template is not configured")
    fast2sms_call("send", {"mobile": phone[-10:], "otp_id": otp_id,
                          "otp_length": 6, "otp_expiry": 10})
    return {"success": True, "phone_number": phone,
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(),
            "message": "WhatsApp OTP requested successfully"}


@router.post("/api/verify-otp")
def verify_otp(payload: dict, db: Session = Depends(get_db)):
    phone = normalize_phone(payload.get("phone_number"))
    otp_code = payload.get("otp_code")
    if not isinstance(otp_code, str) or not re.fullmatch(r"[0-9]{6}", otp_code):
        raise HTTPException(400, "Enter a valid six-digit OTP")
    device_name = payload.get("device_name")
    device_type = payload.get("device_type")
    fast2sms_call("verify", {"mobile": phone[-10:], "otp": otp_code})

    # ✅ update user if exists
    # =========================================
    # FIND OR CREATE USER
    # =========================================

    user = db.query(User).filter(
        User.phone_number == phone
    ).first()

    if user:
        deactivation = db.query(AccountDeactivation).filter(
            AccountDeactivation.phone_number == phone,
            AccountDeactivation.is_deactivated == True
        ).first()
        if deactivation:
            if (datetime.now(timezone.utc) - deactivation.created_at).days >= 30:
                raise HTTPException(403, "Account permanently deleted after 30 days")
            db.delete(deactivation)

    is_new_user = False

    # NEW USER
    if not user:

        is_new_user = True

        user = User(
            phone_number=phone,
            is_phone_verified=True,
            profile_completed=False,
            status=UserStatus.PENDING,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )

        db.add(user)
        db.commit()
        db.refresh(user)

    # EXISTING USER
    else:

        user.is_phone_verified = True
        user.status = UserStatus.ACTIVE
        user.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(user)

    # =========================================
    # GENERATE TOKENS FOR ALL USERS
    # =========================================

    access_token = create_access_token(
        user.id
    )

    refresh_token = create_refresh_token(
        user.id
    )
       
    # ✅ register device
    if device_name and device_type:
        db.query(UserDevice).filter(
            UserDevice.phone_number == phone
        ).update({UserDevice.is_current: False})

        device = db.query(UserDevice).filter_by(
            phone_number=phone,
            device_name=device_name,
            device_type=device_type
        ).first()

        if device:
            device.is_current = True
            device.last_active = datetime.now(timezone.utc)
        else:
            device = UserDevice(
                phone_number=phone,
                device_name=device_name,
                device_type=device_type,
                is_current=True,
                last_active=datetime.now(timezone.utc)
            )
            db.add(device)

        db.commit()

    print("✅ OTP VERIFIED")
    print("📱 Device:", device_name, device_type)
    return {
        "success": True,
        "message": "OTP verified successfully",

        "user": {
            "id": user.id if user else None,
            "first_name": user.first_name if user else None,
            "phone_number": user.phone_number if user else phone,
        },

        "accessToken": access_token if user else None,
        "refreshToken": refresh_token if user else None,

        "is_new_user": is_new_user
    }


@router.post("/api/v1/users/check")
def check_user_exists(user_check: dict, db: Session = Depends(get_db)):
    try:
        phone_number = user_check.get("phone_number")

        if not phone_number:
            raise HTTPException(status_code=400, detail="Phone number required")

        clean_phone = phone_number.replace("+91", "").replace("+", "")

        user = db.query(User).filter(
            (User.phone_number == phone_number) |
            (User.phone_number == clean_phone) |
            (User.phone_number == f"+91{clean_phone}")
        ).first()

        if not user or not user.profile_completed:
            return {"exists": False, "user_data": None}

        # Check deactivation
        deactivation = db.query(AccountDeactivation).filter(
            AccountDeactivation.phone_number == user.phone_number,
            AccountDeactivation.is_deactivated == True
        ).first()

        if deactivation:
            days_passed = (datetime.now(timezone.utc) - deactivation.created_at).days

            if days_passed >= 30:
                return {
                    "exists": False,
                    "blocked": True,
                    "message": "Account permanently deleted after 30 days"
                }

            return {"exists": False, "user_data": None}

        return {
            "exists": True,
            "user_data": {
                "id": user.id,
                "user_id": user.user_id,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
                "profile_picture": user.profile_picture,
                "phone_number": user.phone_number,
                "profile_completed": user.profile_completed,
                "status": user.status.value if user.status else "active"
            }
        }

    except Exception as e:
        print("❌ USERS CHECK ERROR:", str(e))
        raise HTTPException(status_code=500, detail="User check failed")
@router.post("/auth/refresh")
def refresh_token(payload: dict, db: Session = Depends(get_db)):
    token = payload.get("refreshToken")
    if not token:
        raise HTTPException(401, "No refresh token")
    try:
        decoded = decode_token(token)
    except Exception:
        raise HTTPException(401, "Invalid refresh token")
    if not decoded or decoded.get("type") != "refresh" or not decoded.get("user_id"):
        raise HTTPException(401, "Invalid refresh token")
    user = db.query(User).filter(User.id == decoded["user_id"]).first()
    if not user:
        raise HTTPException(401, "User not found")
    return {"success": True, "accessToken": create_access_token(user.id),
            "refreshToken": token}
