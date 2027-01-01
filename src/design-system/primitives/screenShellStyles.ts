import { StyleSheet } from 'react-native'

export const screenShellStyles = StyleSheet.create({
  host: { flex: 1 },
  root: { flex: 1 },
  safe: { flex: 1 },
  version: { textAlign: 'center', fontSize: 11, zIndex: 2 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    elevation: 8,
  },
  headerSide: { zIndex: 2 },
  titleOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  title: { fontSize: 18, textAlign: 'center' },
  headerEnd: { flexDirection: 'row', alignItems: 'center', zIndex: 2 },
  accountBtn: { zIndex: 11 },
  flex: { flex: 1 },
  content: { width: '100%' },
})
