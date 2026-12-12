import { Err, List, P, Step } from '@sdk/content';

export default function Erreurs() {
  return (
    <Step title="Les messages d’erreur">
      <P>Quand une formule ne peut pas donner de résultat, Excel affiche une erreur qui indique la cause :</P>
      <List
        items={[
          <>
            <Err code="DIV0" /> : division par zéro ou par une cellule vide.
          </>,
          <>
            <Err code="NAME" /> : nom inconnu, souvent une fonction mal orthographiée.
          </>,
          <>
            <Err code="VALUE" /> : calcul avec du texte, ou mauvais type d’argument.
          </>,
          <>
            <Err code="REF" /> : référence à une cellule qui n’existe plus.
          </>,
          <>
            <Err code="NA" /> : valeur introuvable, avec les fonctions de recherche.
          </>,
          <>
            <Err code="NUM" /> : nombre impossible, par exemple un rang trop grand.
          </>,
          <>
            <Err code="SPILL" /> : la place manque pour afficher un résultat sur plusieurs cellules.
          </>,
        ]}
      />
      <P>Clique sur une cellule en erreur : le simulateur explique la cause.</P>
    </Step>
  );
}
