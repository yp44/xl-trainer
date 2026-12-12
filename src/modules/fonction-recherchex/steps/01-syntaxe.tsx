import { Callout, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="Deux plages au lieu d’un tableau">
      <P>
        <Fn name="XLOOKUP" /> cherche une valeur dans une plage et renvoie la valeur correspondante d’une
        autre plage. La plage renvoyée peut être à gauche ou à droite : il n’y a pas de numéro de colonne.
      </P>
      <Syntax
        fr="RECHERCHEX(valeur_cherchée; tableau_recherche; tableau_renvoyé; [si_non_trouvé]; [mode_correspondance]; [mode_recherche])"
        en="XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])"
      />
      <P>
        <Formula f='=XLOOKUP(E2,C2:C9,A2:A9,"Inconnu")' /> cherche E2 en colonne C et renvoie la colonne A ; «
        Inconnu » remplace <Err code="NA" />.
      </P>
      <Callout type="attention">
        Par défaut, la correspondance est exacte. Les deux plages doivent avoir le même nombre de lignes,
        sinon le résultat est <Err code="VALUE" />.
      </Callout>
    </Step>
  );
}
