import { StyleSheet, View } from 'react-native'
import type { ReactNode } from 'react'

type Panel<T extends string> = { id: T; node: ReactNode }

type Props<T extends string> = {
  panels: Panel<T>[]
  activeId: T
}

export function StableTabPanels<T extends string>({ panels, activeId }: Props<T>) {
  const maxHeightPanel = panels.reduce(
    (best, p) => (p.node ? p : best),
    panels[0],
  )

  return (
    <View style={styles.grid}>
      {panels.map((panel) => {
        const active = panel.id === activeId
        return (
          <View
            key={panel.id}
            style={[
              styles.panel,
              active ? styles.visible : styles.hidden,
              !active && panel.id !== maxHeightPanel?.id ? styles.collapsed : null,
            ]}
            accessibilityElementsHidden={!active}
            importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
          >
            <View pointerEvents={active ? 'auto' : 'none'}>{panel.node}</View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { position: 'relative' },
  panel: { width: '100%' },
  visible: { opacity: 1, zIndex: 1 },
  hidden: { opacity: 0, position: 'absolute', top: 0, left: 0, right: 0, zIndex: 0 },
  collapsed: { pointerEvents: 'none' },
})