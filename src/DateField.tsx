import React from 'react';
import { View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fromISO, pretty, toISO } from './logic';
import { Body, Button } from './ui';

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const open = () => DateTimePickerAndroid.open({
    value: value ? fromISO(value) : new Date(), mode: 'date',
    onValueChange: (_event, date) => onChange(toISO(date)),
  });
  return (
    <View style={{ gap: 6 }}>
      <Body bold size={14}>{label}</Body>
      <Button kind="line" icon="calendar" title={value ? pretty(value) : 'Choose date'} onPress={open} />
    </View>
  );
}
