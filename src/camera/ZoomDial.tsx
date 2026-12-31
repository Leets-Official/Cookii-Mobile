import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

const radius = 184;
const arc = 106;

const Scale = memo(function Scale({
  minimum,
  factor,
}: {
  minimum: number;
  factor: number;
}) {
  const intervals = Math.round((3 - minimum) * 20);
  return (
    <>
      {Array.from({ length: intervals + 1 }, (_, i) => {
        const angle = arc * (i / intervals - 0.5);
        const major = i % 10 === 0;
        const value = (minimum + i / 20) * factor;
        return (
          <View
            key={i}
            style={[s.spoke, { transform: [{ rotate: angle + "deg" }] }]}
          >
            <View style={[s.tick, major && s.major]} />
            {major && <Text style={s.label}>{value}</Text>}
          </View>
        );
      })}
    </>
  );
});

export function ZoomDial({
  zoom,
  minimum,
  factor,
}: {
  zoom: number;
  minimum: number;
  factor: number;
}) {
  const rotation = arc * (0.5 - (zoom - minimum) / (3 - minimum));
  return (
    <View pointerEvents="none" style={s.window}>
      <View style={[s.wheel, { transform: [{ rotate: rotation + "deg" }] }]}>
        <Scale minimum={minimum} factor={factor} />
      </View>
      <View style={s.needle} />
      <Text style={s.readout}>{(zoom * factor).toFixed(1)}×</Text>
    </View>
  );
}
const s = StyleSheet.create({
  window: {
    position: "absolute",
    bottom: 0,
    height: 130,
    width: "100%",
    overflow: "hidden",
    alignItems: "center",
  },
  wheel: {
    position: "absolute",
    top: 8,
    width: radius * 2,
    height: radius * 2,
    borderRadius: radius,
    backgroundColor: "#0c0c0e99",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ffffff33",
  },
  spoke: {
    position: "absolute",
    height: radius * 2 - 2,
    width: 36,
    alignItems: "center",
    paddingTop: 6,
  },
  tick: { height: 7, width: 1, backgroundColor: "#ffffff90" },
  major: { height: 15, width: 1.5, backgroundColor: "#fff" },
  label: { color: "#fff", fontSize: 11, fontWeight: "600", marginTop: 4 },
  needle: {
    position: "absolute",
    top: 3,
    width: 3,
    height: 25,
    borderRadius: 2,
    backgroundColor: "#ffd000",
  },
  readout: {
    position: "absolute",
    bottom: 22,
    fontSize: 21,
    fontWeight: "600",
    color: "#ffd000",
    fontVariant: ["tabular-nums"],
  },
});
