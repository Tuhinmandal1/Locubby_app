import React, { useState } from 'react';
import { View } from 'react-native';
import { validMobile } from '../logic';
import { Box, Enter } from '../motion';
import { askPermission } from '../reminders';
import { useStore } from '../store';
import { Body, Button, Field, Screen, Title } from '../ui';

/** Each digit drops a slip into the box. The lid shuts when the number is complete. */
export function Login() {
  const { setSettings } = useStore();
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const start = async () => {
    if (!validMobile(mobile)) return setError('Enter a 10-digit mobile number.');
    await askPermission();
    setSettings({ mobile });
  };
  return (
    <Screen>
      <View style={{ height: 24 }} />
      <Box closed={validMobile(mobile)} fill={mobile.length} />
      <Enter index={2}><Title size={38}>Know where you put it.</Title></Enter>
      <Enter index={3}><Body muted>Type your mobile number once and watch it go in the box. It stays on this phone, and no code is sent.</Body></Enter>
      <Enter index={4}>
        <Field label="Mobile number (+91)" value={mobile} keyboardType="number-pad" maxLength={10} placeholder="9876543210" error={error}
          onChangeText={(s) => { setMobile(s.replace(/\D/g, '')); setError(''); }} />
      </Enter>
      <Enter index={5}><Button title="Start using Locubby" onPress={start} /></Enter>
      <Body muted size={13}>Allow notifications when asked, so Locubby can remind you.</Body>
    </Screen>
  );
}
