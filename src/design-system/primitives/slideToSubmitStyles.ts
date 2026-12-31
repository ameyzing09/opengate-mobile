import { StyleSheet } from 'react-native'

export const SLIDE_PUCK = 44
export const SLIDE_INSET = 4

export const slideToSubmitStyles = StyleSheet.create({
  track: {
    minHeight: 52,
    borderRadius: 9999,
    justifyContent: 'center',
    paddingHorizontal: SLIDE_PUCK + 24,
    overflow: 'hidden',
  },
  label: {
    textAlign: 'center',
    fontSize: 15,
    paddingVertical: 14,
  },
  chevrons: {
    position: 'absolute',
    right: 56,
    flexDirection: 'row',
    gap: -6,
  },
  puck: {
    position: 'absolute',
    left: SLIDE_INSET,
    top: SLIDE_INSET,
    width: SLIDE_PUCK,
    height: SLIDE_PUCK,
    borderRadius: SLIDE_PUCK / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
})