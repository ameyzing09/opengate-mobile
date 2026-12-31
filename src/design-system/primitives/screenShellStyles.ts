import { StyleSheet } from 'react-native'

export const screenShellStyles = StyleSheet.create({
  host: { flex: 1 },
  root: { flex: 1 },
  safe: { flex: 1 },
  version: { textAlign: 'center', fontSize: 11, marginTop: 2, zIndex: 2 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    zIndex: 10,
    elevation: 8,
  },
  backSpacer: { width: 44 },
  title: { flex: 1, fontSize: 18, textAlign: 'center' },
  headerEnd: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 44 },
  accountBtn: { zIndex: 11 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  sheetLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 200,
    elevation: 200,
  },
})