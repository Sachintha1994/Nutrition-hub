import { Ionicons } from '@expo/vector-icons';
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet } from 'react-native';

import { Txt } from '@/components/ui/text';
import type { IconName } from '@/components/ui/kit';
import { Palette } from '@/constants/theme';

/** The browser version of the tab bar, laid out like the one on a phone. */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList style={styles.bar}>
        <TabTrigger name="home" href="/" asChild>
          <TabButton icon="home">Today</TabButton>
        </TabTrigger>
        <TabTrigger name="explore" href="/explore" asChild>
          <TabButton icon="add-circle">Add food</TabButton>
        </TabTrigger>
        <TabTrigger name="history" href="/history" asChild>
          <TabButton icon="calendar">History</TabButton>
        </TabTrigger>
        <TabTrigger name="settings" href="/settings" asChild>
          <TabButton icon="settings">Settings</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, icon, ...props }: TabTriggerSlotProps & { icon: string }) {
  const color = isFocused ? Palette.band : Palette.inkMuted;
  return (
    <Pressable {...props} style={styles.tab}>
      <Ionicons name={(isFocused ? icon : `${icon}-outline`) as IconName} size={23} color={color} />
      <Txt variant="small" color={color} style={{ fontSize: 12, lineHeight: 16 }}>
        {children}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: Palette.paper,
    borderTopWidth: 1,
    borderTopColor: Palette.line,
  },
  tab: { flex: 1, maxWidth: 160, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
