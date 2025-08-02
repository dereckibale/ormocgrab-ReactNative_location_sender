import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Button,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import * as Location from "expo-location";

const USERNAMES = ["Dereck", "Michael", "jiedel"];

export default function LocationExample() {
  const [userName, setUserName] = useState("");
  const [hasUserName, setHasUserName] = useState(false);
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [sending, setSending] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationSubscription, setLocationSubscription] = useState(null);

  // Request permissions and start watching location continuously
  const startLocationUpdates = async () => {
    setLoadingLocation(true);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setErrorMsg("Permission to access location was denied");
      setLoadingLocation(false);
      return;
    }

    // Subscribe to location updates
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 1, // Update when device moves at least 1 meter
        timeInterval: 5000,  // Or every 5 seconds (whichever comes first)
      },
      (loc) => {
        setLocation(loc);
      }
    );
    setLocationSubscription(subscription);
    setLoadingLocation(false);
  };

  // Stop location updates on cleanup
  useEffect(() => {
    if (hasUserName) {
      startLocationUpdates();
    }

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
        setLocationSubscription(null);
      }
    };
  }, [hasUserName]);

  // Function to send PATCH request with fresh location
  const updateLocation = async () => {
    if (!location) {
      Alert.alert("Location not available", "Waiting for location update.");
      return;
    }
    if (!userName.trim()) {
      Alert.alert("Username required", "Please select your username.");
      return;
    }

    setSending(true);
    try {
      const response = await fetch("https://ormocgrabserver.onrender.com/members", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: userName.trim(), // use 'username' key if your backend expects it
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert("Update failed", data.error || "Unknown error");
      } else {
        Alert.alert("Success", "Location updated successfully");
      }
    } catch (error) {
      Alert.alert("Network error", error.message);
    }
    setSending(false);
  };

  // Username selection UI
  if (!hasUserName) {
    return (
      <View style={styles.container}>
        <Text style={{ marginBottom: 10, fontSize: 16 }}>
          Please select your username to continue:
        </Text>
        {USERNAMES.map((name) => (
          <TouchableOpacity
            key={name}
            style={[
              styles.usernameButton,
              userName === name && styles.usernameButtonSelected,
            ]}
            onPress={() => setUserName(name)}
          >
            <Text
              style={[
                styles.usernameButtonText,
                userName === name && styles.usernameButtonTextSelected,
              ]}
            >
              {name}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={{ marginTop: 20, width: "60%" }}>
          <Button
            title="Continue"
            onPress={() => {
              if (!userName) {
                Alert.alert("Validation error", "Please select a username");
                return;
              }
              setHasUserName(true);
            }}
          />
        </View>
      </View>
    );
  }

  // Main UI showing location and update button
  return (
    <View style={styles.container}>
      {errorMsg ? (
        <Text style={{ color: "red", marginBottom: 10 }}>{errorMsg}</Text>
      ) : loadingLocation ? (
        <ActivityIndicator size="large" color="#007bff" />
      ) : location ? (
        <Text style={{ marginBottom: 20 }}>
          Latitude: {location.coords.latitude.toFixed(6)}
          {"\n"}Longitude: {location.coords.longitude.toFixed(6)}
        </Text>
      ) : (
        <Text style={{ marginBottom: 20 }}>Waiting for location updates...</Text>
      )}

      <Button
        title={sending ? "Sending..." : "Update Location"}
        onPress={updateLocation}
        disabled={sending || loadingLocation || !!errorMsg}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  usernameButton: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    borderColor: "#007bff",
    borderWidth: 1,
    marginVertical: 5,
    width: 180,
    alignItems: "center",
  },
  usernameButtonSelected: {
    backgroundColor: "#007bff",
  },
  usernameButtonText: {
    color: "#007bff",
    fontSize: 16,
  },
  usernameButtonTextSelected: {
    color: "#fff",
    fontWeight: "bold",
  },
});
