import { StyleSheet } from 'react-native'

export const floatingTabBarStyles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 0 },
  bar: {
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    minHeight: 64,
  },
  row: { flexDirection: 'row', flex: 1, position: 'relative' },
  pill: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    left: 8,
    borderRadius: 9999,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    zIndex: 1,
    paddingVertical: 10,
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    right: -8,
    top: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, lineHeight: 12 },
})