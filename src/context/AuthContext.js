import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth } from '../firebase/config';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';

const AuthContext = createContext({});
const GUEST_NAME_KEY = 'guestDisplayName';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accountName, setAccountName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(GUEST_NAME_KEY).then((name) => {
      if (name) {setGuestName(name);}
    }).catch(() => {});

    const unsubscribe = onAuthStateChanged(getAuth(), (nextUser) => {
      setUser(nextUser);
      setAccountName(nextUser?.displayName || '');
      setLoading(false);
    }, () => setLoading(false));
    return unsubscribe;
  }, []);

  const login = async (email, password) => {
    try {
      setError(null);
      const result = await signInWithEmailAndPassword(getAuth(), email, password);
      return result.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const register = async (email, password, displayName) => {
    try {
      setError(null);
      const result = await createUserWithEmailAndPassword(getAuth(), email, password);
      await updateFirebaseProfile(result.user, { displayName });
      setAccountName(displayName);
      return result.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await signOut(getAuth());
      setUser(null);
      setAccountName('');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateDisplayName = async (name) => {
    const cleanName = name.trim();
    if (!cleanName) {throw new Error('Görünür ad boş olamaz.');}
    if (user) {
      await updateFirebaseProfile(user, { displayName: cleanName });
      setAccountName(cleanName);
    } else {
      await AsyncStorage.setItem(GUEST_NAME_KEY, cleanName);
      setGuestName(cleanName);
    }
    return cleanName;
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    updateDisplayName,
    displayName: accountName || guestName || 'Misafir Kullanıcı',
    isAuthenticated: Boolean(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
