import { strings } from "../strings";
import { styles } from "./styles";
import { useRef, useState } from "react";
import {
  View,
  Pressable,
  Text,
  StyleSheet,
  type GestureResponderEvent,
} from "react-native";
import { ZoomDial } from "./ZoomDial";
import { ULTRA_WIDE_LENS } from "./useCamera";
const DRAG_RANGE = 110;

export function CameraZoom({
  zoom,
  setZoom,
  selectedLens,
  chooseLens,
  adjustmentsLocked,
  recording,
  continuousHalfZoom,
  hasUltraWide,
}: {
  zoom: number;
  setZoom: (value: number) => void;
  selectedLens?: string;
  chooseLens: (wide: boolean, presetZoom?: number) => void;
  adjustmentsLocked: boolean;
  recording: boolean;
  continuousHalfZoom: boolean;
  hasUltraWide: boolean;
}) {
  const ultra = selectedLens === ULTRA_WIDE_LENS;
  const minimum = continuousHalfZoom ? 0.5 : 1;
  const [adjusting, setAdjusting] = useState(false);
  const drag = useRef<{ x: number; y: number; zoom: number } | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const scale = ultra ? 0.5 : 1;
  const moved = useRef(false);
  function update(value: number) {
    setZoom(Math.max(minimum, Math.min(3, Math.round(value * 100) / 100)));
  }

  function beginPinch({ nativeEvent }: GestureResponderEvent) {
    const [a, b] = nativeEvent.touches;
    if (!a || !b || adjustmentsLocked) return;
    const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
    if (distance <= 0) return;
    pinch.current = { distance, zoom };
    drag.current = null;
    moved.current = true;
    setAdjusting(false);
  }

  function move(event: GestureResponderEvent) {
    if (adjustmentsLocked) return;
    const [a, b] = event.nativeEvent.touches;
    if (a && b) {
      if (!pinch.current) return beginPinch(event);
      const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
      update((pinch.current.zoom * distance) / pinch.current.distance);
      return;
    }
    const start = drag.current;
    if (!start || !a || pinch.current) return;
    const dx = a.pageX - start.x;
    if (
      !moved.current &&
      (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(a.pageY - start.y))
    )
      return;
    moved.current = true;
    setAdjusting(true);
    update(start.zoom + (dx * (3 - minimum)) / DRAG_RANGE);
  }
  function end() {
    drag.current = null;
    pinch.current = null;
    setAdjusting(false);
  }
  return (
    <View
      style={StyleSheet.absoluteFill}
      collapsable={false}
      accessible={false}
      onTouchStart={(event) => {
        if (event.nativeEvent.touches.length === 1) moved.current = false;
        else beginPinch(event);
      }}
      onTouchMove={move}
      onTouchEnd={end}
      onTouchCancel={end}
    >
      {adjusting && <ZoomDial zoom={zoom} minimum={minimum} factor={scale} />}
      <View style={[styles.zoomControls, adjusting && { opacity: 0 }]}>
        {([0.5, 1, 3] as const).map((value) => {
          if (value === 0.5 && !hasUltraWide) return null;
          const disabled =
            adjustmentsLocked ||
            (recording && !continuousHalfZoom && (value === 0.5) !== ultra);
          const selected = ultra ? value === 0.5 && zoom === 1 : zoom === value;
          return (
            <Pressable
              key={value}
              testID={`camera-zoom-${value}`}
              accessibilityRole="button"
              accessibilityLabel={
                value === 0.5
                  ? strings.camera.ultra
                  : value === 1
                    ? strings.camera.reset
                    : strings.camera.zoomIn
              }
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              hitSlop={6}
              style={[styles.zoomButton, disabled && styles.disabled]}
              onPressIn={({ nativeEvent }) => {
                if (pinch.current || drag.current) return;
                drag.current = {
                  x: nativeEvent.pageX,
                  y: nativeEvent.pageY,
                  zoom,
                };
              }}
              delayLongPress={250}
              onLongPress={() => {
                if (pinch.current || !drag.current) return;
                moved.current = true;
                setAdjusting(true);
              }}
              onPress={() => {
                if (moved.current) return;
                const ratio = value === 3 ? 3 : 1;
                // 녹화가 끊기지 않도록 녹화 중에는 렌즈 교체 없이 배율만 조절한다.
                if (continuousHalfZoom) setZoom(value);
                else if (recording) setZoom(ratio);
                else chooseLens(value === 0.5, ratio);
              }}
            >
              <Text style={[styles.zoomText, selected && styles.selectedText]}>
                {value}
                {selected ? "x" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
