import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, type IconName } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';

interface ConfirmButtonProps {
  id: string;
  label: string;
  icon: IconName;
  /** What will be lost, shown before the second tap. */
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/** A destructive button that asks once more before it acts. */
export function ConfirmButton({ id, label, icon, question, confirmLabel, onConfirm }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return <Button id={id} label={label} icon={icon} look="dangerSoft" onPress={() => setAsking(true)} />;
  }
  return (
    <View style={{ gap: 10 }}>
      <Txt accessibilityLiveRegion="polite">{question}</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button id={`${id}-cancel`} label="Cancel" look="soft" style={{ flex: 1 }} onPress={() => setAsking(false)} />
        <Button
          id={`${id}-confirm`}
          label={confirmLabel}
          look="danger"
          style={{ flex: 1 }}
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
        />
      </View>
    </View>
  );
}
