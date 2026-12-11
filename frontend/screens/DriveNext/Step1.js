// import React, { useState, useRef, useEffect } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Platform,
//   Modal,
// } from 'react-native';
// import { Colors } from '../../constants/Colors';
// import { Ionicons, MaterialIcons } from '@expo/vector-icons';
// import DateTimePicker from '@react-native-community/datetimepicker';
// import CustomAlert from '../../components/CustomAlert';

// export default function Step1({ 
//   from, 
//   to, 
//   setFrom, 
//   setTo, 
//   setFromCoords, 
//   setToCoords, 
//   dateTime, 
//   setDateTime, 
//   onNext, 
//   navigation, 
//   route, 
//   phoneNumber: phoneNumberProp, 
//   fromCoords, 
//   toCoords, 
//   setRouteOptions,
//   setSelectedRouteIndex,
//   isEdit = false,
//   lockedFields = [],
//   validateDateTime: externalValidateDateTime,
//   onLocationChange, // ADD THIS PROP
// }) {

//   const [selectedDate, setSelectedDate] = useState(dateTime);
//   const [showDatePicker, setShowDatePicker] = useState(false);
//   const [showTimePicker, setShowTimePicker] = useState(false);
  
//   const [alertVisible, setAlertVisible] = useState(false);
//   const [alertConfig, setAlertConfig] = useState({
//     title: "",
//     message: "",
//     icon: "check-circle",
//     iconColor: "#10B981",
//     buttons: []
//   });

//   const showCustomAlert = (title, message, type = 'success') => {
//     let icon = "check-circle";
//     let iconColor = "#10B981";
    
//     if (type === 'error') {
//       icon = "error";
//       iconColor = "#EF4444";
//     } else if (type === 'warning') {
//       icon = "warning";
//       iconColor = "#F59E0B";
//     } else if (type === 'info') {
//       icon = "info";
//       iconColor = Colors.primary;
//     }
    
//     setAlertConfig({
//       title,
//       message,
//       icon,
//       iconColor,
//       buttons: [{ text: 'OK', onPress: () => setAlertVisible(false) }]
//     });
//     setAlertVisible(true);
//   };

//   const validateSelectedTime = (selectedDateTime) => {
//     const now = new Date();
//     const minTime = new Date(now.getTime() + 30 * 60000);
    
//     if (selectedDateTime < now) {
//       showCustomAlert(
//         "Invalid Time",
//         "Cannot select past date and time. Please select a future time.",
//         "warning"
//       );
//       return false;
//     }
    
//     if (selectedDateTime < minTime) {
//       showCustomAlert(
//         "Time Too Soon",
//         `Departure time must be at least 30 minutes from now.\n\nPlease select a time after ${minTime.toLocaleTimeString()}.`,
//         "warning"
//       );
//       return false;
//     }
//     return true;
//   };

//   useEffect(() => {
//     if (fromCoords && typeof fromCoords === 'object' && fromCoords.latitude && fromCoords.longitude) {
//       setFromCoords({ latitude: fromCoords.latitude, longitude: fromCoords.longitude });
//     }
//     if (toCoords && typeof toCoords === 'object' && toCoords.latitude && toCoords.longitude) {
//       setToCoords({ latitude: toCoords.latitude, longitude: toCoords.longitude });
//     }
//   }, []);

//   const formatDateTime = () => {
//     const today = new Date();
//     const isToday = selectedDate.toDateString() === today.toDateString();
    
//     const timeString = selectedDate.toLocaleTimeString('en-IN', {
//       hour: 'numeric',
//       minute: '2-digit',
//       hour12: true,
//     });

//     if (isToday) {
//       return `Today, ${timeString}`;
//     } else {
//       const dateString = selectedDate.toLocaleDateString('en-IN', {
//         weekday: 'short',
//         month: 'short',
//         day: 'numeric'
//       });
//       return `${dateString}, ${timeString}`;
//     }
//   };

//   const showDateTimePicker = () => {
//     if (isEdit && lockedFields.includes('time')) {
//       showCustomAlert(
//         "Time Locked",
//         "Cannot change departure time as you have confirmed bookings. You can only adjust by ±10 minutes through the ride management screen.",
//         "warning"
//       );
//       return;
//     }
//     setShowDatePicker(true);
//   };

//   const onDateChange = (event, selectedDateValue) => {
//     if (Platform.OS === 'android') {
//       setShowDatePicker(false);
//       if (selectedDateValue) {
//         setShowTimePicker(true);
//         setSelectedDate(selectedDateValue);
//       }
//     } else if (Platform.OS === 'ios') {
//       if (selectedDateValue) {
//         const newDateTime = new Date(selectedDateValue);
//         if (validateSelectedTime(newDateTime)) {
//           setSelectedDate(newDateTime);
//           setDateTime(newDateTime);
//         }
//       }
//     }
//   };

//   const onTimeChange = (event, selectedTime) => {
//     setShowTimePicker(false);
//     if (selectedTime) {
//       const newDateTime = new Date(selectedDate);
//       newDateTime.setHours(selectedTime.getHours());
//       newDateTime.setMinutes(selectedTime.getMinutes());
      
//       if (isEdit && lockedFields.includes('time')) {
//         const originalTime = new Date(dateTime);
//         const timeDiffMinutes = Math.abs(newDateTime - originalTime) / 60000;
        
//         if (timeDiffMinutes > 10) {
//           showCustomAlert(
//             "Time Change Limited",
//             "You can only adjust departure time by up to 10 minutes when you have confirmed bookings.\n\nPlease contact passengers if you need to make significant changes.",
//             "warning"
//           );
//           return;
//         }
//       }
      
//       if (validateSelectedTime(newDateTime)) {
//         setSelectedDate(newDateTime);
//         setDateTime(newDateTime);
//       }
//     }
//   };

//   const handleLocationSelect = (location, type) => {
//     console.log(`📍 Location selected for ${type}:`, location);
    
//     const coords = {
//       latitude: location.latitude || location.coords?.latitude || location.coordinates?.[1],
//       longitude: location.longitude || location.coords?.longitude || location.coordinates?.[0]
//     };
    
//     if (type === 'from') {
//       setFrom(location.label || location.name);
//       setFromCoords(coords);
//     } else {
//       setTo(location.label || location.name);
//       setToCoords(coords);
//     }
    
//     setRouteOptions([]);
//     setSelectedRouteIndex(0);
    
//     // NOTIFY PARENT ABOUT LOCATION CHANGE
//     if (onLocationChange) {
//       onLocationChange();
//     }
//   };

//   const calculateDistance = (lat1, lon1, lat2, lon2) => {
//     const R = 6371;
//     const dLat = (lat2 - lat1) * Math.PI / 180;
//     const dLon = (lon2 - lon1) * Math.PI / 180;
//     const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
//               Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
//               Math.sin(dLon/2) * Math.sin(dLon/2);
//     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
//     return R * c;
//   };

//   const handleNext = () => {
//     if (!from || !to) {
//       showCustomAlert('Required Fields', 'Please enter both pickup and destination locations', 'warning');
//       return;
//     }
    
//     if (!fromCoords || !toCoords) {
//       showCustomAlert('Missing Location Details', 'Please select locations from the map to get coordinates.', 'warning');
//       return;
//     }
    
//     const sameLocation = Math.abs(fromCoords.latitude - toCoords.latitude) < 0.0001 &&
//       Math.abs(fromCoords.longitude - toCoords.longitude) < 0.0001;

//     if (sameLocation) {
//       showCustomAlert(
//         'Invalid Route',
//         'Pickup and destination locations cannot be the same.',
//         'warning'
//       );
//       return;
//     }

//     const distance = calculateDistance(
//       fromCoords.latitude, fromCoords.longitude,
//       toCoords.latitude, toCoords.longitude
//     );
    
//     const MIN_DISTANCE_KM = 3;
//     const MAX_DISTANCE_KM = 300;
    
//     if (distance < MIN_DISTANCE_KM) {
//       showCustomAlert(
//         'Distance Too Short',
//         `Pickup and destination are too close (${distance.toFixed(1)} km). Minimum distance is ${MIN_DISTANCE_KM} km for a ride.`,
//         'warning'
//       );
//       return;
//     }
    
//     if (distance > MAX_DISTANCE_KM) {
//       showCustomAlert(
//         'Distance Too Far',
//         `Distance is too far (${distance.toFixed(1)} km). Maximum allowed is ${MAX_DISTANCE_KM} km for daily commutes.`,
//         'warning'
//       );
//       return;
//     }

//     if (!validateSelectedTime(selectedDate)) {
//       return;
//     }

//     onNext();
//   };

//   const isOriginLocked = isEdit && lockedFields.includes('origin');
//   const isDestinationLocked = isEdit && lockedFields.includes('destination');
//   const isTimeLocked = isEdit && lockedFields.includes('time');

//   return (
//     <View style={styles.container}>
//       <View style={styles.titleSection}>
//         <Text style={styles.title}>Route Details</Text>
//         <Text style={styles.sectionTitle}>Where are you going?</Text>
//       </View>

//       <TouchableOpacity
//         style={[styles.locationContainer, isOriginLocked && styles.lockedField]}
//         onPress={() => {
//           if (isOriginLocked) {
//             showCustomAlert(
//               'Location Locked', 
//               'Origin cannot be changed as you have confirmed bookings.\n\nTo change origin, please cancel the ride and create a new one.', 
//               'warning'
//             );
//             return;
//           }
//           navigation.navigate('LocationSearch', { 
//             type: 'from',
//             onSelect: (location) => handleLocationSelect(location, 'from')
//           });
//         }}
//       >
//         <Ionicons name="location-sharp" size={20} color={Colors.success} style={styles.inputIcon} />
//         <Text style={[styles.locationInput, isOriginLocked && styles.lockedText]}>
//           {from || 'From'}
//         </Text>
//         {isOriginLocked && (
//           <MaterialIcons name="lock" size={16} color={Colors.gray} style={styles.lockIcon} />
//         )}
//       </TouchableOpacity>

//       <TouchableOpacity
//         style={[styles.locationContainer, isDestinationLocked && styles.lockedField]}
//         onPress={() => {
//           if (isDestinationLocked) {
//             showCustomAlert(
//               'Location Locked', 
//               'Destination cannot be changed as you have confirmed bookings.\n\nTo change destination, please cancel the ride and create a new one.', 
//               'warning'
//             );
//             return;
//           }
//           navigation.navigate('LocationSearch', { 
//             type: 'to',
//             onSelect: (location) => handleLocationSelect(location, 'to')
//           });
//         }}
//       >
//         <Ionicons name="location-sharp" size={20} color={Colors.secondary} style={styles.inputIcon} />
//         <Text style={[styles.locationInput, isDestinationLocked && styles.lockedText]}>
//           {to || 'To'}
//         </Text>
//         {isDestinationLocked && (
//           <MaterialIcons name="lock" size={16} color={Colors.gray} style={styles.lockIcon} />
//         )}
//       </TouchableOpacity>

//       <View style={styles.whenSection}>
//         <Text style={styles.sectionTitle}>When?</Text>
//         <TouchableOpacity 
//           style={[styles.timeInput, isTimeLocked && styles.lockedField]} 
//           onPress={showDateTimePicker}
//         >
//           <Text style={[styles.timeText, isTimeLocked && styles.lockedText]}>
//             {formatDateTime()}
//           </Text>
//           <Ionicons name="calendar" size={20} color={isTimeLocked ? Colors.gray : Colors.secondary} />
//         </TouchableOpacity>
//         {isTimeLocked && (
//           <Text style={styles.lockedHint}>⚠️ Time adjustment limited to ±10 minutes</Text>
//         )}
//       </View>

//       <TouchableOpacity
//         style={[styles.actionButton, { backgroundColor: Colors.primary }]}
//         onPress={handleNext}
//       >
//         <Text style={styles.actionButtonText}>Continue</Text>
//       </TouchableOpacity>

//       {showDatePicker && Platform.OS === 'android' && (
//         <DateTimePicker
//           value={selectedDate}
//           mode="date"
//           display="default"
//           onChange={onDateChange}
//           minimumDate={new Date()}
//         />
//       )}

//       {showTimePicker && Platform.OS === 'android' && (
//         <DateTimePicker
//           value={selectedDate}
//           mode="time"
//           display="default"
//           onChange={onTimeChange}
//         />
//       )}

//       {Platform.OS === 'ios' && showDatePicker && (
//         <Modal transparent={true} visible={showDatePicker} animationType="slide">
//           <View style={styles.iosPickerContainer}>
//             <View style={styles.iosPickerContent}>
//               <View style={styles.iosPickerHeader}>
//                 <TouchableOpacity onPress={() => setShowDatePicker(false)}>
//                   <Text style={[styles.iosPickerButton, {color: Colors.gray}]}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity onPress={() => setShowDatePicker(false)}>
//                   <Text style={[styles.iosPickerButton, {color: Colors.primary}]}>Done</Text>
//                 </TouchableOpacity>
//               </View>
//               <DateTimePicker
//                 value={selectedDate}
//                 mode="datetime"
//                 display="spinner"
//                 onChange={onDateChange}
//                 minimumDate={new Date()}
//                 textColor={Colors.dark}
//               />
//             </View>
//           </View>
//         </Modal>
//       )}

//       <CustomAlert
//         visible={alertVisible}
//         title={alertConfig.title}
//         message={alertConfig.message}
//         icon={alertConfig.icon}
//         iconColor={alertConfig.iconColor}
//         buttons={alertConfig.buttons}
//         onBackdropPress={() => setAlertVisible(false)}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({ 
//   container: {
//     backgroundColor: 'rgba(255, 255, 255, 0.95)',
//     padding: 18,
//     marginBottom: 16,
//     borderRadius: 28,
//     flex: 1,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 10 },
//     shadowOpacity: 0.15,
//     shadowRadius: 20,
//     elevation: 10,
//     borderWidth: 1,
//     borderColor: 'rgba(229, 231, 235, 0.5)',
//   },
//   titleSection: {
//     marginBottom: 2,
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: Colors.dark,
//     marginBottom: 18,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: Colors.dark,
//     marginBottom: 12,
//   },
//   inputIcon: {
//     marginRight: -10,
//     marginLeft: 10,
//   },
//   locationContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: '#E5E7EB',
//     borderRadius: 14,
//     backgroundColor: '#F9FAFB',
//     marginBottom: 12,
//   },
//   locationInput: {
//     flex: 1,
//     fontSize: 16,
//     color: Colors.dark,
//     fontWeight: '500',
//     paddingHorizontal: 16,
//     paddingVertical: 15,
//   },
//   whenSection: {
//     marginBottom: 2,
//   },
//   timeInput: {
//     borderWidth: 1.5,
//     borderColor: '#E5E7EB',
//     borderRadius: 14,
//     paddingHorizontal: 16,
//     paddingVertical: 15,
//     fontSize: 16,
//     color: Colors.dark,
//     fontWeight: '500',
//     marginBottom: 12,
//     backgroundColor: '#F9FAFB',
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   timeText: {
//     flex: 1,
//     fontSize: 16,
//     color: Colors.dark,
//     fontWeight: '500',
//   },
//   iosPickerContainer: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.5)',
//     justifyContent: 'flex-end',
//   },
//   iosPickerContent: {
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//   },
//   iosPickerHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingHorizontal: 20,
//     paddingVertical: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#e0e0e0',
//   },
//   iosPickerButton: {
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   actionButton: {
//     borderRadius: 16,
//     overflow: 'hidden',
//     marginTop: 15,
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 8 },
//     shadowOpacity: 0.3,
//     shadowRadius: 16,
//     elevation: 8,
//     paddingVertical: 13,
//     alignItems: 'center',
//     justifyContent: 'center',
//     flexDirection: 'row',
//   },
//   actionButtonText: {
//     color: Colors.white,
//     fontSize: 18,
//     fontWeight: '700',
//     letterSpacing: 0.5,
//   },
//   lockedField: {
//     backgroundColor: '#F3F4F6',
//     borderColor: '#D1D5DB',
//   },
//   lockedText: {
//     color: Colors.gray,
//   },
//   lockIcon: {
//     marginRight: 12,
//   },
//   lockedHint: {
//     fontSize: 11,
//     color: Colors.primary,
//     marginTop: -8,
//     marginBottom: 8,
//     marginLeft: 4,
//   },
// });

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';

import MapView, {
  Marker,
  PROVIDER_GOOGLE,
} from 'react-native-maps';

import { Colors } from '../../constants/Colors';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import CustomAlert from '../../components/CustomAlert';

// Default map region
const DEFAULT_REGION = {
  latitude: 28.6139,
  longitude: 77.209,
  latitudeDelta: 0.15,
  longitudeDelta: 0.15,
};

// Validate and normalize coordinates
const normalizeCoords = (coords) => {
  if (!coords) return null;

  const lat = coords.latitude ?? coords.lat;
  const lng = coords.longitude ?? coords.lng ?? coords.lon;

  if (lat == null || lng == null || lat === '' || lng === '') {
    return null;
  }

  const latitude = Number(lat);
  const longitude = Number(lng);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return { latitude, longitude };
};

export default function Step1({
  from,
  to,
  setFrom,
  setTo,
  setFromCoords,
  setToCoords,
  dateTime,
  setDateTime,
  onNext,
  navigation,
  route,
  phoneNumber: phoneNumberProp,
  fromCoords,
  toCoords,
  setRouteOptions,
  setSelectedRouteIndex,
  isEdit = false,
  lockedFields = [],
  validateDateTime: externalValidateDateTime,
  onLocationChange,
}) {
  const mapRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);

  const [selectedDate, setSelectedDate] = useState(
    dateTime ? new Date(dateTime) : new Date(Date.now() + 3600000)
  );

  const [pickerDate, setPickerDate] = useState(selectedDate);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [alertVisible, setAlertVisible] = useState(false);

  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    icon: 'check-circle',
    iconColor: '#10B981',
    buttons: [],
  });

  const origin = normalizeCoords(fromCoords);
  const destination = normalizeCoords(toCoords);

  const isOriginLocked =
    isEdit && lockedFields.includes('origin');

  const isDestinationLocked =
    isEdit && lockedFields.includes('destination');

  const isTimeLocked =
    isEdit && lockedFields.includes('time');

  // ==========================================
  // CUSTOM ALERT
  // ==========================================

  const showCustomAlert = (
    title,
    message,
    type = 'success'
  ) => {
    let icon = 'check-circle';
    let iconColor = '#10B981';

    if (type === 'error') {
      icon = 'error';
      iconColor = '#EF4444';
    } else if (type === 'warning') {
      icon = 'warning';
      iconColor = '#F59E0B';
    } else if (type === 'info') {
      icon = 'info';
      iconColor = Colors.primary;
    }

    setAlertConfig({
      title,
      message,
      icon,
      iconColor,
      buttons: [
        {
          text: 'OK',
          onPress: () => setAlertVisible(false),
        },
      ],
    });

    setAlertVisible(true);
  };

  // ==========================================
  // AUTOMATIC MAP CAMERA
  // ==========================================

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    const start = normalizeCoords(fromCoords);
    const end = normalizeCoords(toCoords);

    const timer = setTimeout(() => {
      if (!mapRef.current) return;

      if (start && end) {
        mapRef.current.fitToCoordinates(
          [start, end],
          {
            edgePadding: {
              top: 60,
              right: 60,
              bottom: 60,
              left: 60,
            },
            animated: true,
          }
        );
      } else if (start || end) {
        const point = start || end;

        mapRef.current.animateToRegion(
          {
            ...point,
            latitudeDelta: 0.025,
            longitudeDelta: 0.025,
          },
          500
        );
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [
    mapReady,
    fromCoords?.latitude,
    fromCoords?.longitude,
    toCoords?.latitude,
    toCoords?.longitude,
  ]);

  // Synchronize date from parent
  useEffect(() => {
    if (dateTime) {
      const value = new Date(dateTime);

      if (!Number.isNaN(value.getTime())) {
        setSelectedDate(value);
      }
    }
  }, [dateTime]);

  // ==========================================
  // DATE AND TIME VALIDATION
  // ==========================================

  const validateSelectedTime = (value) => {
    const now = new Date();
    const minTime = new Date(
      now.getTime() + 30 * 60000
    );

    if (
      !(value instanceof Date) ||
      Number.isNaN(value.getTime())
    ) {
      showCustomAlert(
        'Invalid Time',
        'Please select a valid departure time.',
        'warning'
      );
      return false;
    }

    if (value < now) {
      showCustomAlert(
        'Invalid Time',
        'Cannot select past date and time. Please select a future time.',
        'warning'
      );
      return false;
    }

    if (value < minTime) {
      showCustomAlert(
        'Time Too Soon',
        `Departure time must be at least 30 minutes from now.\n\nPlease select a time after ${minTime.toLocaleTimeString()}.`,
        'warning'
      );
      return false;
    }

    return true;
  };

  const formatDateTime = () => {
    const today = new Date();

    const isToday =
      selectedDate.toDateString() ===
      today.toDateString();

    const timeString =
      selectedDate.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });

    if (isToday) {
      return `Today, ${timeString}`;
    }

    const dateString =
      selectedDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

    return `${dateString}, ${timeString}`;
  };

  const showDateTimePicker = () => {
    if (isTimeLocked) {
      showCustomAlert(
        'Time Locked',
        'Cannot change departure time as you have confirmed bookings. You can only adjust by ±10 minutes through the ride management screen.',
        'warning'
      );
      return;
    }

    setPickerDate(new Date(selectedDate));
    setShowDatePicker(true);
  };

  const onDateChange = (event, value) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);

      if (event.type === 'dismissed' || !value) {
        return;
      }

      setPickerDate(value);
      setShowTimePicker(true);
    } else if (value) {
      setPickerDate(value);
    }
  };

  const onTimeChange = (event, value) => {
    setShowTimePicker(false);

    if (event.type === 'dismissed' || !value) {
      return;
    }

    const newDateTime = new Date(pickerDate);

    newDateTime.setHours(
      value.getHours(),
      value.getMinutes(),
      0,
      0
    );

    if (validateSelectedTime(newDateTime)) {
      setSelectedDate(newDateTime);
      setDateTime(newDateTime);
    }
  };

  const handleIOSDateConfirm = () => {
    setShowDatePicker(false);

    if (validateSelectedTime(pickerDate)) {
      setSelectedDate(pickerDate);
      setDateTime(pickerDate);
    }
  };

  // ==========================================
  // LOCATION SELECTION
  // ==========================================

  const handleLocationSelect = (location, type) => {
    if (!location) return;

    const coords = normalizeCoords({
      latitude:
        location.latitude ??
        location.coords?.latitude ??
        location.coordinates?.[1],

      longitude:
        location.longitude ??
        location.coords?.longitude ??
        location.coordinates?.[0],
    });

    if (!coords) {
      showCustomAlert(
        'Invalid Location',
        'Unable to get location coordinates. Please select another location.',
        'warning'
      );
      return;
    }

    const locationName =
      location.label ||
      location.name ||
      location.address ||
      'Selected Location';

    if (type === 'from') {
      setFrom(locationName);
      setFromCoords(coords);
    } else {
      setTo(locationName);
      setToCoords(coords);
    }

    // Clear previous route options
    setRouteOptions?.([]);
    setSelectedRouteIndex?.(0);

    // Notify parent
    onLocationChange?.();
  };

  const openLocationSearch = (type) => {
    if (type === 'from' && isOriginLocked) {
      showCustomAlert(
        'Location Locked',
        'Origin cannot be changed as you have confirmed bookings.\n\nTo change origin, please cancel the ride and create a new one.',
        'warning'
      );
      return;
    }

    if (type === 'to' && isDestinationLocked) {
      showCustomAlert(
        'Location Locked',
        'Destination cannot be changed as you have confirmed bookings.\n\nTo change destination, please cancel the ride and create a new one.',
        'warning'
      );
      return;
    }

    navigation.navigate('LocationSearch', {
      type,
      onSelect: (location) =>
        handleLocationSelect(location, type),
      // Let LocationSearchScreen centre its map on the existing value for
      // this field and validate against the opposite field (previously no
      // caller passed these, so that validation never ran).
      initialLocation:
        type === 'from'
          ? origin
            ? { ...origin, coordinates: [origin.longitude, origin.latitude], label: from }
            : undefined
          : destination
            ? { ...destination, coordinates: [destination.longitude, destination.latitude], label: to }
            : undefined,
      currentFromLocation: origin
        ? { ...origin, coordinates: [origin.longitude, origin.latitude], label: from }
        : undefined,
      currentToLocation: destination
        ? { ...destination, coordinates: [destination.longitude, destination.latitude], label: to }
        : undefined,
    });
  };

  // ==========================================
  // DISTANCE CALCULATION
  // ==========================================

  const calculateDistance = (
    lat1,
    lon1,
    lat2,
    lon2
  ) => {
    const R = 6371;

    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;

    const safeA = Math.min(1, Math.max(0, a));

    const c =
      2 *
      Math.atan2(
        Math.sqrt(safeA),
        Math.sqrt(1 - safeA)
      );

    return R * c;
  };

  // ==========================================
  // CONTINUE TO STEP 2
  // ==========================================

  const handleNext = () => {
    if (!from || !to) {
      showCustomAlert(
        'Required Fields',
        'Please enter both pickup and destination locations.',
        'warning'
      );
      return;
    }

    if (!origin || !destination) {
      showCustomAlert(
        'Missing Location Details',
        'Please select locations from the map to get coordinates.',
        'warning'
      );
      return;
    }

    const sameLocation =
      Math.abs(
        origin.latitude - destination.latitude
      ) < 0.0001 &&
      Math.abs(
        origin.longitude - destination.longitude
      ) < 0.0001;

    if (sameLocation) {
      showCustomAlert(
        'Invalid Route',
        'Pickup and destination locations cannot be the same.',
        'warning'
      );
      return;
    }

    const distance = calculateDistance(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude
    );

    const MIN_DISTANCE_KM = 3;
    const MAX_DISTANCE_KM = 300;

    if (distance < MIN_DISTANCE_KM) {
      showCustomAlert(
        'Distance Too Short',
        `Pickup and destination are too close (${distance.toFixed(1)} km). Minimum distance is ${MIN_DISTANCE_KM} km for a ride.`,
        'warning'
      );
      return;
    }

    if (distance > MAX_DISTANCE_KM) {
      showCustomAlert(
        'Distance Too Far',
        `Distance is too far (${distance.toFixed(1)} km). Maximum allowed is ${MAX_DISTANCE_KM} km for daily commutes.`,
        'warning'
      );
      return;
    }

    if (!validateSelectedTime(selectedDate)) {
      return;
    }

    if (!dateTime) {
      setDateTime(selectedDate);
    }

    onNext();
  };

  // ==========================================
  // MAP RESET BUTTON
  // ==========================================

  const handleFitMap = () => {
    if (!mapReady || !mapRef.current) return;

    if (origin && destination) {
      mapRef.current.fitToCoordinates(
        [origin, destination],
        {
          edgePadding: {
            top: 60,
            bottom: 60,
            left: 60,
            right: 60,
          },
          animated: true,
        }
      );
    } else if (origin || destination) {
      mapRef.current.animateToRegion(
        {
          ...(origin || destination),
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        },
        500
      );
    } else {
      mapRef.current.animateToRegion(
        DEFAULT_REGION,
        500
      );
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        contentContainerStyle={styles.scrollContent}
      >
        {/* TITLE */}

        <View style={styles.titleSection}>
          <Text style={styles.title}>
            Route Details
          </Text>

          <Text style={styles.sectionTitle}>
            Where are you going?
          </Text>
        </View>

        {/* FROM LOCATION */}

        <TouchableOpacity
          style={[
            styles.locationContainer,
            isOriginLocked && styles.lockedField,
          ]}
          activeOpacity={0.8}
          onPress={() => openLocationSearch('from')}
        >
          <Ionicons
            name="location-sharp"
            size={22}
            color="#22C55E"
            style={styles.inputIcon}
          />

          <Text
            numberOfLines={2}
            style={[
              styles.locationInput,
              !from && styles.placeholder,
              isOriginLocked && styles.lockedText,
            ]}
          >
            {from || 'From'}
          </Text>

          {isOriginLocked ? (
            <MaterialIcons
              name="lock"
              size={16}
              color={Colors.gray}
              style={styles.lockIcon}
            />
          ) : (
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.gray}
              style={styles.lockIcon}
            />
          )}
        </TouchableOpacity>

        {/* TO LOCATION */}

        <TouchableOpacity
          style={[
            styles.locationContainer,
            isDestinationLocked && styles.lockedField,
          ]}
          activeOpacity={0.8}
          onPress={() => openLocationSearch('to')}
        >
          <Ionicons
            name="location-sharp"
            size={22}
            color="#EF4444"
            style={styles.inputIcon}
          />

          <Text
            numberOfLines={2}
            style={[
              styles.locationInput,
              !to && styles.placeholder,
              isDestinationLocked && styles.lockedText,
            ]}
          >
            {to || 'To'}
          </Text>

          {isDestinationLocked ? (
            <MaterialIcons
              name="lock"
              size={16}
              color={Colors.gray}
              style={styles.lockIcon}
            />
          ) : (
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.gray}
              style={styles.lockIcon}
            />
          )}
        </TouchableOpacity>

        {/* GOOGLE MAP */}

        <View style={styles.mapWrap}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={
              origin || destination
                ? {
                    ...(origin || destination),
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                  }
                : DEFAULT_REGION
            }
            onMapReady={() => setMapReady(true)}
            mapType="standard"
            zoomEnabled
            scrollEnabled
            rotateEnabled
            pitchEnabled={false}
            showsCompass
            showsMyLocationButton={false}
            toolbarEnabled={false}
            moveOnMarkerPress={false}
          >
            {/* FROM MARKER */}

            {origin && (
              <Marker
                identifier="origin"
                coordinate={origin}
                title="From"
                description={from}
                pinColor="#22C55E"
              />
            )}

            {/* TO MARKER */}

            {destination && (
              <Marker
                identifier="destination"
                coordinate={destination}
                title="To"
                description={to}
                pinColor="#EF4444"
              />
            )}
          </MapView>

          {/* FIT MAP BUTTON */}

          <TouchableOpacity
            style={styles.fitMapButton}
            onPress={handleFitMap}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name="my-location"
              size={23}
              color={Colors.primary}
            />
          </TouchableOpacity>

          {/* EMPTY MAP MESSAGE */}

          {!origin && !destination && (
            <View
              style={styles.mapHint}
              pointerEvents="none"
            >
              <Ionicons
                name="map-outline"
                size={16}
                color={Colors.primary}
              />

              <Text style={styles.mapHintText}>
                Select your From and To locations
              </Text>
            </View>
          )}
        </View>

        {/* MAP LEGEND */}

        <View style={styles.mapLegend}>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: '#22C55E' },
              ]}
            />
            <Text style={styles.legendText}>
              Pickup
            </Text>
          </View>

          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: '#EF4444' },
              ]}
            />
            <Text style={styles.legendText}>
              Destination
            </Text>
          </View>
        </View>

        {/* ROUTE INFORMATION */}

        {origin && destination && (
          <View style={styles.routeInfo}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={Colors.primary}
            />

            <Text style={styles.routeInfoText}>
              Continue to select your preferred driving
              route.
            </Text>
          </View>
        )}

        {/* DATE AND TIME */}

        <View style={styles.whenSection}>
          <Text style={styles.sectionTitle}>
            When?
          </Text>

          <TouchableOpacity
            style={[
              styles.timeInput,
              isTimeLocked && styles.lockedField,
            ]}
            onPress={showDateTimePicker}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.timeText,
                isTimeLocked && styles.lockedText,
              ]}
            >
              {formatDateTime()}
            </Text>

            <Ionicons
              name="calendar"
              size={21}
              color={
                isTimeLocked
                  ? Colors.gray
                  : Colors.secondary
              }
            />
          </TouchableOpacity>

          {isTimeLocked && (
            <Text style={styles.lockedHint}>
              Time adjustment limited to ±10 minutes
              through ride management.
            </Text>
          )}
        </View>

        {/* CONTINUE BUTTON */}

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.actionButtonText}>
            Continue
          </Text>

          <Ionicons
            name="arrow-forward"
            size={21}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </ScrollView>

      {/* ANDROID DATE PICKER */}

      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickerDate}
          mode="date"
          display="default"
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* ANDROID TIME PICKER */}

      {showTimePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickerDate}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}

      {/* IOS DATE TIME PICKER */}

      {Platform.OS === 'ios' && showDatePicker && (
        <Modal
          transparent
          visible={showDatePicker}
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.iosPickerContainer}>
            <View style={styles.iosPickerContent}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                >
                  <Text
                    style={[
                      styles.iosPickerButton,
                      { color: Colors.gray },
                    ]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleIOSDateConfirm}
                >
                  <Text
                    style={[
                      styles.iosPickerButton,
                      { color: Colors.primary },
                    ]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>

              <DateTimePicker
                value={pickerDate}
                mode="datetime"
                display="spinner"
                onChange={onDateChange}
                minimumDate={new Date()}
                textColor={Colors.dark}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* CUSTOM ALERT */}

      <CustomAlert
        visible={alertVisible}
        title={alertConfig.title}
        message={alertConfig.message}
        icon={alertConfig.icon}
        iconColor={alertConfig.iconColor}
        buttons={alertConfig.buttons}
        onBackdropPress={() => setAlertVisible(false)}
      />
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 18,
    marginBottom: 16,
    borderRadius: 28,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(229, 231, 235, 0.5)',
  },

  scrollContent: {
    paddingBottom: 8,
  },

  titleSection: {
    marginBottom: 2,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.dark,
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.dark,
    marginBottom: 12,
  },

  inputIcon: {
    marginLeft: 12,
  },

  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
    minHeight: 54,
  },

  locationInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.dark,
    fontWeight: '500',
    paddingHorizontal: 12,
    paddingVertical: 15,
  },

  placeholder: {
    color: '#9CA3AF',
  },

  // GOOGLE MAP STYLES

  mapWrap: {
    height: 280,
    width: '100%',
    marginTop: 2,
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },

  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },

  fitMapButton: {
    position: 'absolute',
    bottom: 14,
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },

  mapHint: {
    position: 'absolute',
    top: 12,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 6,
  },

  mapHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.dark,
    flexShrink: 1,
  },

  mapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 14,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.gray,
  },

  routeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },

  routeInfoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.primary,
    fontWeight: '500',
  },

  // DATE AND TIME STYLES

  whenSection: {
    marginTop: 2,
    marginBottom: 2,
  },

  timeInput: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  timeText: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark,
    fontWeight: '500',
  },

  iosPickerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  iosPickerContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },

  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },

  iosPickerButton: {
    fontSize: 16,
    fontWeight: '600',
  },

  // CONTINUE BUTTON

  actionButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    marginTop: 10,
    shadowColor: Colors.primary,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },

  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // LOCKED FIELDS

  lockedField: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },

  lockedText: {
    color: Colors.gray,
  },

  lockIcon: {
    marginRight: 12,
  },

  lockedHint: {
    fontSize: 11,
    color: Colors.primary,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
  },
});
