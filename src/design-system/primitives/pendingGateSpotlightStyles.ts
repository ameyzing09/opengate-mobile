import { StyleSheet } from 'react-native'

export const pendingGateSpotlightStyles = StyleSheet.create({
  topStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveLabel: { flexDirection: 'row', alignItems: 'center' },
  headerLabel: { fontSize: 15, flex: 1, minWidth: 0 },
  rightCluster: { flexDirection: 'row', alignItems: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center' },
  pagerHit: { justifyContent: 'center', alignItems: 'center' },
  page: { fontSize: 13, minWidth: 48, textAlign: 'center' },
  viewAllHit: { justifyContent: 'center', paddingHorizontal: 4 },
  viewAllLabel: { fontSize: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
})