import { BLUE, CREAM, INK, ORANGE, PINK, VERMILION, YELLOW } from "./colors";
import { FACE, FACE_OUTLINE, KNOT } from "./face";
import { blob, line, OutlinedBlob, OutlinedLine } from "./shapes";

const FINGERS = "M764 630L766 580M764 630L801 595M764 630L814 632";

function Surroundings() {
  return (
    <>
      <ellipse cx="520" cy="978" rx="190" ry="22" fill={INK} opacity=".16" />
      <path {...line("M150 600L96 584M160 680L104 700M196 752L156 794", YELLOW, 18)} />
      <path {...line("M880 620L930 600M874 700L922 726", ORANGE, 18)} />
    </>
  );
}

function Tail() {
  return (
    <>
      <OutlinedBlob
        d="M424 760C300 812 150 770 138 640C132 566 176 520 232 514C218 560 232 600 270 612C300 540 388 560 392 620C440 640 470 700 424 760Z"
        color={CREAM}
        width={20}
        outline={40}
      />
      <path
        {...blob(
          "M232 514C176 520 132 566 140 646C170 630 200 634 226 650C222 620 244 606 270 612C232 600 218 560 232 514Z",
          ORANGE,
          10,
        )}
      />
    </>
  );
}

function Limbs() {
  return (
    <>
      <OutlinedLine d="M462 828Q430 896 368 888" color={CREAM} width={66} outline={88} />
      <OutlinedLine d="M566 828Q600 880 586 940" color={CREAM} width={66} outline={88} />
      <OutlinedLine d="M424 668Q330 650 300 560" color={BLUE} width={74} outline={96} />
      <OutlinedLine d="M600 668Q700 690 752 640" color={BLUE} width={74} outline={96} />
    </>
  );
}

function Coat() {
  return (
    <>
      <OutlinedBlob d="M440 620Q512 596 584 620L646 838Q512 884 378 838Z" color={BLUE} width={20} outline={40} />
      <path {...blob("M470 616L512 714L554 616Z", CREAM, 8)} />
      <path {...line("M458 620L514 744M566 620L510 744", CREAM, 30)} />
      <path {...line("M414 768Q512 796 610 768", VERMILION, 42)} />
      <OutlinedBlob d="M548 776L600 850L566 862L532 786Z" color={VERMILION} width={6} outline={26} />
      <circle cx="538" cy="778" r="22" fill={VERMILION} />
      <circle cx="428" cy="822" r="15" fill={CREAM} />
      <circle cx="470" cy="834" r="15" fill={CREAM} />
      <circle cx="560" cy="834" r="15" fill={CREAM} />
      <circle cx="602" cy="822" r="15" fill={CREAM} />
    </>
  );
}

function Lantern() {
  return (
    <>
      <OutlinedLine d="M300 560L230 440" color={YELLOW} width={16} outline={34} />
      <g transform="rotate(-28 196 376)">
        <ellipse cx="196" cy="376" rx="92" ry="100" fill={CREAM} stroke={INK} strokeWidth="16" />
        <path {...line("M148 346Q196 362 244 346M160 382H232M172 352V424M220 352V424", VERMILION, 20)} />
      </g>
    </>
  );
}

function Paws() {
  return (
    <>
      <circle cx="300" cy="560" r="42" fill={INK} />
      <circle cx="300" cy="560" r="31" fill={CREAM} />
      <circle cx="764" cy="630" r="46" fill={INK} />
      <path {...line(FINGERS, INK, 52)} />
      <circle cx="764" cy="630" r="35" fill={CREAM} />
      <path {...line(FINGERS, CREAM, 30)} />
    </>
  );
}

function Wink() {
  return (
    <>
      <circle cx="402" cy="578" r="50" fill={INK} />
      <circle cx="421" cy="559" r="18" fill="#FFFFFF" />
      <circle cx="388" cy="600" r="8" fill="#FFFFFF" />
      <path {...line("M574 592Q626 538 678 592", INK, 30)} />
      <ellipse cx="342" cy="662" rx="46" ry="28" fill={PINK} />
      <ellipse cx="682" cy="662" rx="46" ry="28" fill={PINK} />
      <path {...blob("M494 626H530L512 646Z", INK, 20)} />
      <path {...blob("M462 670Q512 690 562 670Q550 744 512 744Q474 744 462 670Z", INK, 16)} />
      <path d="M486 724Q512 700 538 724Q526 742 512 742Q498 742 486 724Z" fill={ORANGE} />
    </>
  );
}

function Head() {
  return (
    <g transform="translate(528 410) rotate(7) scale(.82) translate(-512 -570)">
      {FACE_OUTLINE.map((shape) => (
        <path key={shape.d} {...shape} />
      ))}
      {FACE.map((shape) => (
        <path key={shape.d} {...shape} />
      ))}
      <circle {...KNOT} />
      <circle cx="404" cy="441" r="13" fill={CREAM} />
      <circle cx="512" cy="427" r="17" fill={CREAM} />
      <circle cx="620" cy="441" r="13" fill={CREAM} />
      <Wink />
    </g>
  );
}

export function Mascot({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="60 50 920 960" aria-hidden="true">
      <Surroundings />
      <Tail />
      <Limbs />
      <Coat />
      <Lantern />
      <Paws />
      <Head />
    </svg>
  );
}
