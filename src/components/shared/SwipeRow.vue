<template>
  <div
    class="swipe-row q-item-type"
    :class="{ 'swipe-row--collapsed': isCollapsed }"
  >
    <div class="swipe-row__clip">
      <div
        ref="hostRef"
        class="swipe-row__host"
        @pointerdown="handlePointerDown"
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
            <span class="swipe-row__stack">
              <span
                ref="bubbleRef"
                class="swipe-row__bubble"
              >
                <q-icon
                  :name="icon"
                  size="20px"
                />
              </span>
              <span
                ref="captionRef"
                class="swipe-row__caption"
              >
                {{ label }}
              </span>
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
// From a closed row, a swipe a little past the open position only opens it
const GROW_DEAD_ZONE = 40
// A row the parent kept (e.g. the delete failed) comes back after this long
const RESTORE_AFTER_MS = 6000

const hostRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const bubbleRef = ref<HTMLElement | null>(null)
const captionRef = ref<HTMLElement | null>(null)
const isCollapsed = ref(false)

let reach = 0
let growFrom = ACTION_WIDTH + GROW_DEAD_ZONE
let collapseTimer: ReturnType<typeof setTimeout> | undefined
let restoreTimer: ReturnType<typeof setTimeout> | undefined

function render(offset: number) {
  const host = hostRef.value
  const track = trackRef.value
  const content = contentRef.value
  const bubble = bubbleRef.value
  const caption = captionRef.value
  if (!host || !track || !content || !bubble || !caption) return

  reach = Math.max(0, -offset)
  const lift = Math.min(1, reach / ACTION_WIDTH)
  const progress = Math.min(1, Math.max(0, (reach - 8) / (ACTION_WIDTH - 8)))

  content.style.transform = reach > 0 ? `translate3d(${offset}px, 0, 0)` : ''
  content.style.borderRadius = lift > 0 ? `${MAX_RADIUS * lift}px` : ''
  track.style.width = `${reach}px`
  track.style.visibility = reach > 0 ? 'visible' : 'hidden'

  host.style.setProperty('--swipe-extra', `${Math.max(0, reach - growFrom)}px`)
  bubble.style.transform = progress < 1 ? `scale(${0.4 + 0.6 * progress})` : ''
  bubble.style.opacity = progress < 1 ? String(progress) : ''
  caption.style.opacity = progress < 1 ? String(progress) : ''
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

// From an open row, the button takes all the extra room right away
function handlePointerDown(event: PointerEvent) {
  growFrom = reach >= ACTION_WIDTH ? ACTION_WIDTH : ACTION_WIDTH + GROW_DEAD_ZONE
  onPointerDown(event)
}

function restore() {
  isCollapsed.value = false
  swipe.reset()
}

onMounted(() => {
  render(0)
  // Capture-phase listeners: a tap that closes the row must not reach the row's own
  // click handler, and a row swipe must not reach swipeable ancestors
  hostRef.value?.addEventListener('click', onClickCapture, true)
  hostRef.value?.addEventListener('touchmove', onTouchMoveCapture, { capture: true, passive: true })
})

onBeforeUnmount(() => {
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

// A q-list separator moves with the row, so no line stays across the revealed area
.q-list--separator > .q-item-type + .swipe-row,
.q-list--separator > .q-virtual-scroll__content > .q-item-type + .swipe-row {
  border-top-width: 0;

  .swipe-row__content {
    border-top: 1px solid var(--separator-color);
  }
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
  // Keeps the content's z-index inside the row, so fixed bars stay on top
  isolation: isolate;
}

// One row height everywhere: room for the 40px button and its caption
.swipe-row__content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 64px;
  background: hsl(var(--card));
  will-change: transform;

  > :deep(*) {
    flex: 1 0 auto;
  }
}

.swipe-row__track {
  position: absolute;
  inset: 0 0 0 auto;
  width: 0;
  overflow: hidden;
  visibility: hidden;
}

.swipe-row__action {
  display: flex;
  align-items: center;
  // The button sits at the right edge; a full swipe grows it to the left
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  padding: 0 12px;
  border: 0;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.swipe-row__stack {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: calc(40px + var(--swipe-extra, 0px));
}

.swipe-row__bubble {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40px;
  border-radius: var(--radius-full);
  background: hsl(var(--destructive));
  color: #fff;
  transform-origin: center;
}

.swipe-row__caption {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  color: hsl(var(--destructive-soft-fg));
  white-space: nowrap;
}
</style>
