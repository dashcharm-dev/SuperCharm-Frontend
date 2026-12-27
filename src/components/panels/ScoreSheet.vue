<script setup lang="ts">
/* eslint-disable vue/prop-name-casing */
/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  PIANO_KEYS: any;
  SCROLL_THUMB_HEIGHT: any;
  STAFF_HEIGHT: any;
  STAFF_ROW_HEIGHT: any;
  TECH_THUMB_HEIGHT: any;
  annotateResizeCursor: any;
  bindScoreStripRef: any;
  bindStaffSvgRefRef: any;
  onMarkerHover: any;
  onPitchWheel: any;
  onRollTouch: any;
  openDiction: any;
  openMarkerEditor: any;
  panOnly: any;
  pickTechniquePoint: any;
  pinch: any;
  pitchPath: any;
  pitchScrollRow: any;
  playheadX: any;
  rgbAlpha: any;
  rulerTicks: any;
  staffLines: any;
  staffMarkers: any;
  staffNotes: any;
  staffScrollThumbTop: any;
  staffWidth: any;
  startMarkerDrag: any;
  startNoteDrag: any;
  startStaffScrollDrag: any;
  startTechResize: any;
  startTechniqueControlDrag: any;
  startTechniqueHandleDrag: any;
  startTransitionDrag: any;
  t: any;
  techMiniTrackHeight: any;
  techThumbTop: any;
  techniqueControls: any;
  techniqueDropX: any;
  techniqueEventPaths: any;
  techniqueGuidePaths: any;
  techniqueHandles: any;
  techniqueHeight: any;
  techniqueView: any;
  techniqueWaveformPath: any;
  transitionHandles: any;
}
defineProps<Props>();
</script>

<template>
<!-- eslint-disable vue/no-mutating-props -->
<!-- eslint-disable vue/prop-name-casing -->
        <div :ref="bindScoreStripRef" class="score-strip" :class="{ 'pan-only': panOnly }"
          @touchstart="onRollTouch" @touchmove="onRollTouch"
          @touchend="pinch = undefined" @touchcancel="pinch = undefined">
          <div class="ruler-line">
            <svg
              class="ruler-svg"
              :width="staffWidth"
              :height="40"
              :viewBox="`0 0 ${staffWidth} 40`"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <template v-for="tick in rulerTicks" :key="tick.key">
                <line
                  v-if="!tick.major"
                  :x1="tick.x"
                  :y1="tick.y1"
                  :x2="tick.x"
                  :y2="tick.y2"
                  stroke="rgb(0,0,0)"
                  stroke-width="1"
                />
                <template v-else>
                  <line
                    :x1="tick.x"
                    y1="0"
                    :x2="tick.x"
                    y2="40"
                    stroke="rgb(0,0,0)"
                    stroke-width="1"
                  />
                  <text
                    :x="tick.x + 2"
                    y="0"
                    text-anchor="start"
                    dominant-baseline="text-before-edge"
                    font-size="small"
                    fill="rgb(0 0 100 / 0.3)"
                  >{{ tick.label }}</text>
                </template>
              </template>
            </svg>
            <span class="legend">
              <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerWhole') }}&nbsp;</span><br />
              <span>&nbsp;&nbsp;&nbsp;{{ t('editor.rulerQuarter') }}&nbsp;</span>
            </span>
          </div>

          <div class="staff-line" @wheel.prevent="onPitchWheel">
            <svg
              :ref="bindStaffSvgRefRef"
              class="score-svg"
              :width="staffWidth"
              :height="STAFF_HEIGHT"
              :viewBox="`0 0 ${staffWidth} ${STAFF_HEIGHT}`"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <line
                v-for="line in staffLines"
                :key="`line-${line.pitch}`"
                x1="0"
                :y1="line.y"
                :x2="staffWidth"
                :y2="line.y"
                :stroke="line.stroke"
                stroke-width="1"
              />
              <path
                v-if="pitchPath"
                :d="pitchPath"
                fill="none"
                stroke="rgb(0 0 255 / 0.6)"
                stroke-width="1"
              />
              <path
                v-if="pitchPath"
                :d="pitchPath"
                fill="none"
                class="pitch-curve"
                stroke="rgb(0 0 0 / 0.55)"
                stroke-width="1"
              />
              <template v-for="note in staffNotes" :key="note.key">
                <line
                  :x1="note.endX"
                  y1="0"
                  :x2="note.endX"
                  :y2="STAFF_HEIGHT"
                  class="duration-line"
                  stroke="rgb(0,180,0)"
                  stroke-width="1"
                />
                <rect
                  class="duration-hit"
                  :x="note.endX"
                  y="0"
                  width="1"
                  :height="STAFF_HEIGHT"
                  fill="transparent"
                  :style="{ cursor: annotateResizeCursor }"
                  :title="t('editor.noteResizeTooltip')"
                  @pointerdown="startNoteDrag($event, note, 'resize')"
                />
              </template>
              <g
                v-for="note in staffNotes"
                :key="'pitch-' + note.key"
                class="staff-note"
                style="cursor: ns-resize"
                @dblclick.stop.prevent="openDiction(note)"
                @pointerdown="startNoteDrag($event, note, 'move')"
              >
                <rect class="pitch-hit" :x="note.x - 16" :y="note.y - 18"
                  width="32" height="36" fill="transparent" />
                <rect
                  :x="note.boxX"
                  :y="note.boxY"
                  :width="note.boxW"
                  :height="note.boxH"
                  fill="rgba(255, 180, 0, 0.6)"
                  stroke="rgba(255, 180, 0, 1)"
                  stroke-width="1"
                />
                <text
                  :key="note.display"
                  :x="note.x"
                  :y="note.y"
                  text-anchor="middle"
                  dominant-baseline="middle"
                  font-size="16"
                  fill="#000000"
                >{{ note.display }}</text>
              </g>
              <circle
                v-for="handle in transitionHandles"
                :key="handle.key"
                :cx="handle.x"
                :cy="handle.y"
                r="5"
                fill="rgb(0 0 255 / 0.1)"
                stroke="rgb(0 0 255 / 0.2)"
                stroke-width="1"
                style="cursor: e-resize"
                @pointerdown.stop="startTransitionDrag($event, handle)"
              />
              <g
                v-for="marker in staffMarkers"
                :key="marker.key"
                class="staff-marker"
                :style="{ cursor: marker.cursor }"
                @pointerdown.stop="startMarkerDrag($event, marker)"
                @mouseenter="onMarkerHover(marker, true)"
                @mouseleave="onMarkerHover(marker, false)"
                @dblclick.stop="openMarkerEditor($event, marker)"
                @contextmenu.stop="openMarkerEditor($event, marker)"
              >
                <title>{{ marker.title }}</title>
                <image
                  :href="marker.href"
                  :x="marker.x - 10"
                  :y="marker.y - 10"
                  width="20"
                  height="20"
                  :style="{
                    opacity: marker.opacity,
                    filter: marker.filter,
                    cursor: marker.cursor,
                  }"
                />
              </g>
              <line
                v-if="playheadX !== null"
                class="playhead"
                :x1="playheadX"
                y1="0"
                :x2="playheadX"
                :y2="STAFF_HEIGHT"
                pointer-events="none"
                stroke="rgb(255 106 161)"
                stroke-width="3"
              />
            </svg>

            <div class="keyboard">
              <div
                class="keyboard-inner"
                :style="{ transform: `translateY(-${pitchScrollRow * STAFF_ROW_HEIGHT}px)` }"
              >
                <div
                  v-for="key in PIANO_KEYS"
                  :key="key.pitch"
                  class="piano-key"
                  :style="{ top: `${key.row * STAFF_ROW_HEIGHT}px` }"
                >
                  <span class="key-name">{{ key.name }}</span>
                  <span class="key-solfege">
                    {{ key.solfege }}<span
                      v-if="key.dots"
                      :class="key.dotsBelow ? 'key-dots dots-below' : 'key-dots dots-above'"
                    >{{ '•'.repeat(key.dots) }}</span>
                  </span>
                  <span v-if="key.hasBlackBelow" class="black-key"></span>
                </div>
              </div>
            </div>

            <div class="staff-scrollbar" @pointerdown="startStaffScrollDrag">
              <img src="/_279.png" class="scrollbar-cap" draggable="false" alt="" />
              <img src="/_278.png" class="scrollbar-track" draggable="false" alt="" />
              <img src="/_277.png" class="scrollbar-cap" draggable="false" alt="" />
              <img
                src="/_280.png"
                class="scrollbar-thumb"
                draggable="false"
                :style="{ top: `${staffScrollThumbTop}px`, height: `${SCROLL_THUMB_HEIGHT}px` }"
                alt=""
              />
            </div>
          </div>

          <div class="technique-line">
            <svg
              class="technique-svg"
              @pointerdown.capture="pickTechniquePoint"
              :width="staffWidth"
              :height="techniqueHeight"
              :viewBox="`0 0 ${staffWidth} ${techniqueHeight}`"
              :style="{ height: `${techniqueHeight}px` }"
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
            >
              <line
                v-if="techniqueView !== 'waveform'"
                x1="0"
                :y1="techniqueHeight / 2"
                :x2="staffWidth"
                :y2="techniqueHeight / 2"
                stroke="rgb(100,100,100)"
                stroke-width="1"
              />
              <path
                v-if="techniqueView === 'waveform' && techniqueWaveformPath"
                :d="techniqueWaveformPath"
                fill="none"
                stroke="rgba(0,25,100,0.5)"
                stroke-width="1"
              />
              <template v-if="techniqueView !== 'waveform'">
                <path
                  v-for="(d, i) in techniqueGuidePaths"
                  :key="`guide-${i}`"
                  :d="d"
                  fill="none"
                  stroke="rgba(144, 65, 45, 0.07)"
                  stroke-width="1"
                />
              </template>
              <path
                v-for="curve in techniqueEventPaths"
                :key="curve.key"
                :d="curve.d"
                :fill="curve.fill"
                :stroke="curve.stroke"
                stroke-width="1"
              />
              <line v-if="techniqueDropX !== null" :x1="techniqueDropX" :x2="techniqueDropX"
                y1="0" :y2="techniqueHeight" stroke="#176e50" stroke-width="2" pointer-events="none" />
              <circle
                v-for="handle in techniqueHandles"
                :key="handle.key"
                :cx="handle.cx"
                :cy="handle.cy"
                r="3"
                fill="rgba(180,20,0,0.1)"
                stroke="rgb(180,20,0)"
                stroke-width="1"
                :style="{
                  cursor: handle.kind === 'start' || handle.kind === 'end' ? 'ew-resize' : 'move',
                }"
                @pointerdown="startTechniqueHandleDrag($event, handle)"
              />
              <rect
                v-for="control in techniqueControls"
                :key="control.key"
                :x="control.x - 4"
                :y="control.y - 4"
                width="8"
                height="8"
                :fill="rgbAlpha(control.color, 0.1)"
                :stroke="rgbAlpha(control.color, 1)"
                stroke-width="1"
                :style="{ cursor: control.cursor }"
                @pointerdown="startTechniqueControlDrag($event, control)"
              />
            </svg>
            <div class="tech-height-control" :style="{ height: `${techniqueHeight}px` }">
              <div
                class="tech-mini-scroll"
                :style="{ height: `${techniqueHeight}px` }"
                @pointerdown="startTechResize"
              >
                <img src="/_279.png" class="mini-cap" draggable="false" alt="" />
                <img
                  src="/_278.png"
                  class="mini-track"
                  draggable="false"
                  :style="{ height: `${techMiniTrackHeight}px` }"
                  alt=""
                />
                <img src="/_277.png" class="mini-cap" draggable="false" alt="" />
                <img
                  src="/_280.png"
                  class="mini-thumb"
                  draggable="false"
                  :style="{ top: `${techThumbTop}px`, height: `${TECH_THUMB_HEIGHT}px` }"
                  alt=""
                />
              </div>
              <span class="tech-height-label">{{ t('editor.techniqueHeight') }}</span>
            </div>
          </div>
        </div>
</template>
