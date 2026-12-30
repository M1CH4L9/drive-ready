import React from "react";
import Svg, { Path, Rect, Circle, G, Text as Label } from "react-native-svg";
// Small illustrations after the Polish road sign plates, Dz.U. 2019 poz. 2310.
// They identify study topics. The official images in the question bank stay untouched.
const blue = "#0A54C1",
  red = "#E52D35",
  yellow = "#FFDA26",
  black = "#10131A",
  white = "#FFF";
function car(x: number, y: number, c = black) {
  return (
    <G transform={"translate(" + x + " " + y + ")"}>
      <Path
        d="M0 9L2 7L4 1Q9 -1 14 1L16 7L18 9V16H16V19H12V16H6V19H2V16H0Z"
        fill={c}
      />
      <Path d="M4 7L6 2H12L14 7Z" fill="white" />
    </G>
  );
}
function arrow(x: number, y: number, c: string, down = false) {
  return (
    <Path
      transform={
        "translate(" + x + " " + y + ") rotate(" + (down ? 180 : 0) + ")"
      }
      d="M-3.5 16V-4H-10L0-16L10-4H3.5V16Z"
      fill={c}
    />
  );
}
function danger(body: React.ReactNode) {
  return (
    <>
      <Path d="M29 6Q32 1 35 6L61 53Q64 59 57 59H7Q0 59 3 53Z" fill={red} />
      <Path d="M32 10L56 54H8Z" fill={yellow} />
      {body}
    </>
  );
}
function info(body: React.ReactNode, interior = false) {
  return (
    <>
      <Rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="4"
        fill={blue}
        stroke={white}
        strokeWidth="2"
      />
      {interior && (
        <Rect x="10" y="10" width="44" height="37" rx="2" fill={white} />
      )}
      {body}
    </>
  );
}
function ban(body: React.ReactNode) {
  return (
    <>
      <Circle cx="32" cy="32" r="30" fill={red} />
      <Circle cx="32" cy="32" r="23" fill={white} />
      {body}
    </>
  );
}
function text(s: string, y = 41, size = 25, fill = black) {
  return (
    <Label
      x={32}
      y={y}
      fontFamily="sans-serif"
      fontWeight="bold"
      fontSize={size}
      textAnchor="middle"
      fill={fill}
    >
      {s}
    </Label>
  );
}
const bend = <Path d="M20 49Q19 30 36 29L36 24L45 32L36 40V35Q26 36 27 49Z" />;
const warning = danger(
  <>
    <Path d="M28 22H36L34 41H30Z" />
    <Circle cx={32} cy={47} r={3.5} />
  </>,
);
const signs: Record<string, React.ReactNode> = {
  "Znaki ostrzegawcze": warning,
  "Pierwsza pomoc": info(
    <Path d="M27 14H37V24H47V34H37V44H27V34H17V24H27Z" fill="#087D4B" />,
    true,
  ),
  "Wypadki i awarie": danger(
    <>
      <G transform="translate(15 40) rotate(-17) scale(.8)">{car(0, 0)}</G>
      <G transform="translate(34 34) rotate(17) scale(.8)">{car(0, 0)}</G>
      <Path d="M31 38L25 29L31 31L32 20L35 30L40 28L34 38Z" />
    </>,
  ),
  "Przejazdy kolejowe": danger(
    <Path d="M18 37H46V41H18ZM16 45H48V48H16ZM21 34H25V51H21ZM27 32H31V51H27ZM33 32H37V51H33ZM39 34H43V51H39Z" />,
  ),
  "Sygnalizacja i kierowanie ruchem": danger(
    <>
      <Rect x={26} y={20} width={12} height={32} rx={3} />
      {[red, yellow, "#15B060"].map((c, i) => (
        <Circle key={c} cx={32} cy={26 + i * 10} r={4} fill={c} />
      ))}
    </>,
  ),
  "Znaki poziome": (
    <>
      <Rect x={4} y={4} width={56} height={56} rx={6} fill="#444F61" />
      <Path
        d="M14 9V55M50 9V55M32 9V19M32 27V37M32 45V55"
        stroke={white}
        strokeWidth={4}
      />
    </>
  ),
  "Znaki zakazu i nakazu": (
    <>
      <Circle cx={32} cy={32} r={30} fill={red} />
      <Rect x={10} y={26} width={44} height={12} fill={white} />
    </>
  ),
  "Światła i sygnały": (
    <G fill="none" stroke="#1AAD88" strokeWidth={4}>
      <Path d="M31 15Q65 15 57 40Q53 49 31 49Q21 32 31 15ZM4 26L21 18M4 35L20 27M4 44L20 36M4 53L21 45" />
    </G>
  ),
  "Stan kierowcy": info(
    <>
      <Path d="M14 41V17H19V29H48Q51 29 51 35V41H46V37H19V41Z" />
      <Circle cx="24" cy="23" r="4" />
      <Rect x="30" y="19" width="19" height="8" rx="3" />
    </>,
    true,
  ),
  "Dokumenty i uprawnienia": info(
    <>
      <Rect x={10} y={15} width={44} height={33} rx={4} fill={white} />
      <Circle cx={21} cy={27} r={5} fill={blue} />
      <Path
        fill={blue}
        d="M13 40Q21 25 29 40ZM32 22H49V25H32ZM32 29H49V32H32ZM32 36H42V39H32Z"
      />
    </>,
  ),
  "Pasażerowie i ładunek": ban(
    <>
      {text("5t", 32, 20)}
      <Path d="M14 34H19V38H45V34H50V46H45V42H19V46H14Z" />
    </>,
  ),
  "Stan techniczny i obsługa": info(
    <Path d="M17 37L34 23Q33 12 45 14L39 20L43 24L50 17Q52 29 40 29L22 43Q16 45 17 37Z" />,
    true,
  ),
  Holowanie: ban(
    <>
      <G transform="translate(10 25) scale(.79)">
        {car(0, 0)}
        {car(37, 0)}
      </G>
      <Path d="M25 35H39" stroke={black} strokeWidth={3} />
    </>,
  ),
  Wyprzedzanie: ban(
    <>
      {car(12, 23, red)}
      {car(34, 23)}
    </>,
  ),
  "Wymijanie i omijanie": info(
    <>
      {arrow(21, 33, red, true)}
      {arrow(42, 32, white)}
    </>,
  ),
  "Zatrzymanie i postój": info(text("P", 49, 47, white)),
  "Włączanie się do ruchu": (
    <>
      <Path
        d="M5 8H59L32 57Z"
        fill={yellow}
        stroke={red}
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </>
  ),
  "Zmiana pasa i jazda na suwak": info(
    <Path
      fill={white}
      d="M17 53V24H10L21 10L32 24H25V53ZM40 53V41L31 31L36 25L48 38V53Z"
    />,
  ),
  "Piesi i przejścia": info(
    <>
      <Path fill={white} d="M32 9L56 52H8Z" />
      <Circle cx={32} cy={24} r={3} />
      <Path
        d="M34 30L30 37L24 45M30 37L40 45M24 35L31 29L38 35"
        fill="none"
        stroke={black}
        strokeWidth={3}
      />
      <Path
        d="M18 49H47"
        stroke={black}
        strokeDasharray="4 2"
        strokeWidth={3}
      />
    </>,
  ),
  "Rowerzyści i hulajnogi": (
    <>
      <Circle
        cx={32}
        cy={32}
        r={29}
        fill={blue}
        stroke={white}
        strokeWidth="2"
      />
      <G stroke={white} strokeWidth={2.5} fill="none">
        <Circle cx={18} cy={39} r={9} />
        <Circle cx={46} cy={39} r={9} />
        <Path d="M18 39L25 25H40L31 39H18M31 39L23 20M18 20H28M46 39L38 18H46" />
      </G>
    </>
  ),
  "Pojazdy uprzywilejowane": info(text("H", 49, 46, white)),
  "Pierwszeństwo przejazdu": (
    <>
      <Path
        d="M32 2L62 32L32 62L2 32Z"
        stroke={black}
        strokeWidth={1}
        fill={white}
      />
      <Path d="M32 8L56 32L32 56L8 32Z" fill={yellow} />
    </>
  ),
  "Prędkość i odstęp": ban(text("50", 42, 29)),
  "Cofanie i zawracanie": ban(
    <>
      <Path
        d="M44 48V27C44 11 22 11 22 27V41"
        fill="none"
        stroke={black}
        strokeWidth="6"
      />
      <Path d="M12 34H32L22 47Z" />
      <Path d="M14 14L50 50" stroke={red} strokeWidth="5" />
    </>,
  ),
  "Znaki pionowe i tabliczki": (
    <>
      <Path
        d="M20 4H44L60 20V44L44 60H20L4 44V20Z"
        fill="#D52A32"
        stroke={white}
        strokeWidth="2"
      />
      {text("STOP", 39, 18, white)}
    </>
  ),
  "Autostrady, drogi ekspresowe i tunele": info(
    <Path
      fill={white}
      d="M27 12H30L26 52H15ZM34 12H37L49 52H38ZM10 24H54V29H10ZM12 29H16V38H12ZM48 29H52V38H48Z"
    />,
  ),
  "Skrzyżowania i zmiana kierunku": danger(
    <Path d="M24 29L32 36L40 29L44 34L36 40L44 47L40 51L32 44L24 51L20 47L28 40L20 34Z" />,
  ),
  "Technika jazdy": danger(bend),
  "Droga i pasy ruchu": danger(
    <G transform="translate(32 39) scale(.72)">
      {arrow(-9, 0, black, true)}
      {arrow(9, 0, black)}
    </G>,
  ),
  "Bezpieczeństwo na drodze": danger(
    <Path
      d="M21 45H43L37 37H35L32 29L26 37Z M16 49H48"
      stroke={black}
      strokeWidth="3"
      strokeLinejoin="round"
    />,
  ),
};
export function TopicSign({ name }: { name: string }) {
  return (
    <Svg width={46} height={46} viewBox="0 0 64 64" accessible={false}>
      {signs[name] ?? warning}
    </Svg>
  );
}
