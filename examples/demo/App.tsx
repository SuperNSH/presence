import { mount, signal, Text, View } from "nsh";
import { Presence } from "nsh-presence";

const card = signal(false);
const quick = signal(false);

const shown = { opacity: 1, translateY: 0, transitionProperty: "opacity, transform", transitionDuration: 240 };
const hidden = { opacity: 0, translateY: 16, transitionProperty: "opacity, transform", transitionDuration: 240 };
const quickShown = { ...shown, transitionDuration: 90 };
const quickHidden = { ...hidden, transitionDuration: 90 };

function App() {
  return (
    <View class="flex-1 gap-4 p-6">
      <Text class="text-foreground">Presence</Text>
      <Text
        testID="card-toggle"
        role="button"
        onPress={() => card.set(!card())}
        class="rounded-(--radius) bg-muted px-3 py-2 text-foreground"
      >
        {card() ? "Hide card" : "Show card"}
      </Text>
      <Presence show={card()} style={shown} startingStyle={hidden} endingStyle={hidden}>
        <View class="rounded-(--radius) bg-muted p-4">
          <Text class="text-foreground">A card that fades and slides</Text>
        </View>
      </Presence>
      <Text
        testID="quick-toggle"
        role="button"
        onPress={() => quick.set(!quick())}
        class="rounded-(--radius) bg-muted px-3 py-2 text-foreground"
      >
        {quick() ? "Quick: hide" : "Quick: show"}
      </Text>
      <Presence show={quick()} style={quickShown} startingStyle={quickHidden} endingStyle={quickHidden}>
        <View class="rounded-(--radius) bg-muted p-4">
          <Text class="text-foreground">Toggle me quickly</Text>
        </View>
      </Presence>
    </View>
  );
}

mount(App);
