import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { Fonts, Palette } from '@/constants/theme';

const TABS = [
  { name: 'index', label: 'Today', icon: require('@/assets/images/tabIcons/home.png') },
  { name: 'explore', label: 'Add food', icon: require('@/assets/images/tabIcons/explore.png') },
  { name: 'history', label: 'History', icon: require('@/assets/images/tabIcons/history.png') },
  { name: 'settings', label: 'Settings', icon: require('@/assets/images/tabIcons/settings.png') },
];

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={Palette.paper}
      indicatorColor="#DDF0E3"
      tintColor={Palette.band}
      iconColor={{ default: Palette.inkMuted, selected: Palette.band }}
      labelStyle={{
        default: { color: Palette.inkMuted, fontSize: 12, fontFamily: Fonts.medium },
        selected: { color: Palette.band, fontSize: 12, fontFamily: Fonts.semibold },
      }}>
      {TABS.map(({ name, label, icon }) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={icon} renderingMode="template" />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
