import { Kbd, List, P, Step } from '@sdk/content';

export default function Clavier() {
  return (
    <Step title="Se déplacer au clavier">
      <List
        items={[
          <>les flèches déplacent la cellule active d’une case ;</>,
          <>
            <Kbd>Maj</Kbd>+flèche étend la sélection ;
          </>,
          <>
            <Kbd>Ctrl</Kbd>+flèche saute au bord du bloc de données : la dernière cellule remplie avant un
            vide ;
          </>,
          <>
            <Kbd>Ctrl</Kbd>+<Kbd>Maj</Kbd>+flèche sélectionne jusqu’à ce bord ;
          </>,
          <>
            <Kbd>Ctrl</Kbd>+<Kbd>Origine</Kbd> revient en A1 ;
          </>,
          <>
            <Kbd>Ctrl</Kbd>+<Kbd>A</Kbd> sélectionne le bloc de données autour de la cellule active, puis
            toute la feuille au deuxième appui.
          </>,
        ]}
      />
      <P>
        Pour une colonne entière : <Kbd>Ctrl</Kbd>+<Kbd>Espace</Kbd>. Pour une ligne entière : <Kbd>Maj</Kbd>+
        <Kbd>Espace</Kbd>.
      </P>
    </Step>
  );
}
