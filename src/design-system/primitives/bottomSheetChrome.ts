import { StyleSheet } from 'react-native'

export const bottomSheetChromeStyles = StyleSheet.create({
  sheetLayer: { zIndex: 200, elevation: 200 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  title: { flex: 1, fontSize: 18 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: { fontSize: 22, lineHeight: 24, marginTop: -2 },
  bodyPad: { paddingHorizontal: 20, gap: 12 },
  scrollBody: { paddingHorizontal: 20, gap: 12 },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  scrollColumn: { flex: 1 },
  pinned: { flexShrink: 0 },
  scrollFlex: { flex: 1 },
})