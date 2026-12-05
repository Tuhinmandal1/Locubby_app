import React from 'react';
import { Field } from './ui';
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <Field label={label} value={value} onChangeText={onChange} placeholder="YYYY-MM-DD" />;
}
