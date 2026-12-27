import { mount, signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const faded = signal(false);
const appearing = signal(false);
const pinged = signal(true);

const red = { width: 80, height: 80, backgroundColor: "#ff0000" };
const magenta = { width: 80, height: 80, backgroundColor: "#ff00ff" };
const blue = { width: 80, height: 80, backgroundColor: "#0000ff" };
const slot = { position: "absolute", top: 80, width: 80, height: 80 } as const;
const shown = { opacity: 1, transitionProperty: "opacity", transitionDuration: 1900, transitionTimingFunction: "linear" } as const;
const clear = { opacity: 0 };
const ping = { animationName: "ping", animationDuration: 1900, animationIterationCount: 1 } as const;

function Button(props: { id: string; top: number; onPress: () => void }) {
  return (
    <View
      testID={props.id}
      role="button"
      accessibilityLabel={props.id}
      onPress={props.onPress}
      style={{ position: "absolute", top: props.top, left: 20, height: 44, width: 200 }}
    >
      <Text style={{ color: "#000000" }}>{props.id}</Text>
    </View>
  );
}

function App() {
  return (
    <View testID="root" style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View testID="faded-slot" style={{ ...slot, left: 20 }}>
        <Presence show={faded()} style={shown} startingStyle={clear} endingStyle={clear}>
          <View testID="faded" style={red} />
        </Presence>
      </View>
      <View testID="appeared-slot" style={{ ...slot, left: 130 }}>
        {appearing() && (
          <Presence show appear style={shown} startingStyle={clear}>
            <View testID="appeared" style={magenta} />
          </Presence>
        )}
      </View>
      <View testID="pinged-slot" style={{ ...slot, left: 270 }}>
        <Presence show={pinged()} endingStyle={ping}>
          <View testID="pinged" style={blue} />
        </Presence>
      </View>
      <Button id="fade" top={240} onPress={() => faded.set(!faded())} />
      <Button id="appear" top={300} onPress={() => appearing.set(true)} />
      <Button id="ping" top={360} onPress={() => pinged.set(false)} />
    </View>
  );
}

mount(App);
