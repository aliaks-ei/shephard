<template>
  <div
    class="swipe-row q-item-type"
    :class="{ 'swipe-row--collapsed': isCollapsed }"
  >
    <div class="swipe-row__clip">
      <div
        ref="hostRef"
        class="swipe-row__host"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <div
          ref="trackRef"
          class="swipe-row__track"
        >
          <button
            type="button"
            class="swipe-row__action"
            data-swipe-action
            :aria-label="label"
            tabindex="-1"
            @click="commit()"
          >
            <span
              ref="bubbleRef"
              class="swipe-row__bubble"
            >
              <q-icon
                :name="icon"
                size="20px"
              />
              <span class="swipe-row__bubble-label">{{ label }}</span>
            </span>
            <span
              ref="captionRef"
              class="swipe-row__caption"
            >
              {{ label }}
            </span>
          </button>
        </div>

        <div
          ref="contentRef"
          class="swipe-row__content"
        >
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useSwipeRow } from 'src/composables/useSwipeRow'
import { MOTION_MS } from 'src/utils/motion'

withDefaults(
  defineProps<{
    label?: string
    icon?: string
  }>(),
  {
    label: 'Delete',
    icon: 'eva-trash-2-outline',
  },
)

const emit = defineEmits<{
  action: []
}>()

// Resting open width: room for the round button and its caption
const ACTION_WIDTH = 80
const MAX_RADIUS = 16
// A row the parent kept (e.g. the delete failed) comes back after this long
const RESTORE_AFTER_MS = 6000

const hostRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const bubbleRef = ref<HTMLElement | null>(null)
const captionRef = ref<HTMLElement | null>(null)
const isCollapsed = ref(false)

let wasFull = false
let snapTimer: ReturnType<typeof setTimeout> | undefined
let collapseTimer: ReturnType<typeof setTimeout> | undefined
let restoreTimer: ReturnType<typeof setTimeout> | undefined

function render(offset: number, isFull: boolean) {
  const host = hostRef.value
  const track = trackRef.value
  const content = contentRef.value
  const bubble = bubbleRef.value
  const caption = captionRef.value
  if (!host || !track || !content || !bubble || !caption) return

  const reach = Math.max(0, -offset)
  const lift = Math.min(1, reach / ACTION_WIDTH)
  const progress = Math.min(1, Math.max(0, (reach - 8) / (ACTION_WIDTH - 8)))

  content.style.transform = reach > 0 ? `translate3d(${offset}px, 0, 0)` : ''
  content.style.borderRadius = lift > 0 ? `${MAX_RADIUS * lift}px` : ''
  content.style.boxShadow =
    lift > 0
      ? `0 2px 10px hsl(0 0% 0% / ${0.1 * lift}), 0 0 0 1px hsl(0 0% 0% / ${0.04 * lift})`
      : ''
  track.style.width = `${reach}px`
  track.style.visibility = reach > 0 ? 'visible' : 'hidden'

  if (isFull !== wasFull) {
    wasFull = isFull
    // Animate the circle-to-pill change; while dragging, positions track the finger
    host.classList.add('swipe-row--snapping')
    clearTimeout(snapTimer)
    snapTimer = setTimeout(() => host.classList.remove('swipe-row--snapping'), MOTION_MS.base)
  }
  host.classList.toggle('swipe-row--full', isFull)
  bubble.style.transform = isFull ? '' : `scale(${0.4 + 0.6 * progress})`
  bubble.style.opacity = isFull ? '' : String(progress)
  caption.style.opacity = isFull ? '0' : String(progress)
}

const swipe = useSwipeRow({
  host: hostRef,
  actionWidth: ACTION_WIDTH,
  render,
  onCommit: () => {
    isCollapsed.value = true
    collapseTimer = setTimeout(() => {
      emit('action')
      restoreTimer = setTimeout(restore, RESTORE_AFTER_MS)
    }, MOTION_MS.base)
  },
})

const {
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  onTouchMoveCapture,
  commit,
} = swipe

function restore() {
  isCollapsed.value = false
  swipe.reset()
}

onMounted(() => {
  render(0, false)
  // Capture-phase listeners: a tap that closes the row must not reach the row's own
  // click handler, and a row swipe must not reach swipeable ancestors
  hostRef.value?.addEventListener('click', onClickCapture, true)
  hostRef.value?.addEventListener('touchmove', onTouchMoveCapture, { capture: true, passive: true })
})

onBeforeUnmount(() => {
  clearTimeout(snapTimer)
  clearTimeout(collapseTimer)
  clearTimeout(restoreTimer)
})
</script>

<style lang="scss" scoped>
.swipe-row {
  display: grid;
  grid-template-rows: 1fr;
  transition:
    grid-template-rows var(--duration-base) var(--ease-out-quint),
    opacity var(--duration-base) var(--ease-out-quint);
}

.swipe-row--collapsed {
  grid-template-rows: 0fr;
  opacity: 0;
}

.swipe-row__clip {
  min-height: 0;
  overflow: hidden;
}

.swipe-row__host {
  position: relative;
  // Vertical scrolling stays native; horizontal moves come to the row
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  background: hsl(var(--background));
}

.swipe-row__content {
  position: relative;
  z-index: 1;
  background: hsl(var(--card));
  will-change: transform;
}

.swipe-row__track {
  position: absolute;
  inset: 0 0 0 auto;
  width: 0;
  overflow: hidden;
  visibility: hidden;
  container-type: size;
}

.swipe-row__action {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.swipe-row__bubble {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  width: 40px;
  height: 40px;
  padding: 0 10px;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: hsl(var(--destructive));
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transform-origin: center;

  .q-icon {
    flex: none;
  }
}

.swipe-row__bubble-label {
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-out-quint);
}

.swipe-row__caption {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  color: hsl(var(--destructive-soft-fg));
}

.swipe-row--full {
  .swipe-row__action {
    align-items: flex-start;
    padding-left: 8px;
  }

  .swipe-row__bubble {
    width: calc(100% - 16px);
  }

  .swipe-row__bubble-label {
    opacity: 1;
  }

  .swipe-row__caption {
    display: none;
  }
}

.swipe-row--snapping .swipe-row__bubble {
  transition:
    width var(--duration-base) var(--ease-out-quint),
    transform var(--duration-base) var(--ease-out-quint);
}

// Short rows (inline editors) have no room for the caption under the circle
@container (max-height: 63px) {
  .swipe-row__caption {
    display: none;
  }
}
</style>
