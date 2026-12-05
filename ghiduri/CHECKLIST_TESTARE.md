# Checklist de testare

Bifați pe măsură ce verificați. Dacă un pas nu iese, raportați în grup cu formatul din regulile de lucru (cine, ecran, textul exact al erorii, captură).

## A. Autentificare și sincronizare (P3, cu internet)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| Login `tehnician1@polihack.test` | Se deschide lista de lucrări cu „Salut, Andrei Ionescu” | ☐ |
| Bara de sus | Scrie „Conectat” și, după câteva secunde, „Datele au fost trimise cu succes” | ☐ |
| Trage în jos lista | Se actualizează; apar „Familia Pop” (programată) și „Cabinet Stomatologic DentaVita” (în lucru) | ☐ |
| Pe dashboard, creează o lucrare nouă pentru Andrei | În max. 30 s apare pe telefon (sau după „Sincronizează”) | ☐ |

## B. Fluxul unei lucrări (P3, ecran aprins)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| Deschide „Familia Pop” → „Navighează” | Se deschide harta către adresă | ☐ |
| „Am ajuns” → „Sunt de acord” → permite locația | Starea devine „În lucru”; apare „Locația se partajează…” și notificarea permanentă | ☐ |
| Ești departe de adresă (>150 m) | Avertisment „În afara zonei”; etichetă și pe dashboard | ☐ |
| Poză înainte | Miniatura apare; „în telefon” apoi „trimisă” | ☐ |
| Checklist: nu bifa totul | Nu poți cere semnătura; după poză și deviz apare butonul dezactivat, cu câți pași mai ai | ☐ |
| Bifează toți pașii | Butonul de semnătură se activează | ☐ |
| Poză după + observații | Se salvează | ☐ |

## C. Dictare și deviz (P3)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| Dictează: „am schimbat pompa de circulație și am lucrat două ore” | Textul apare în câmp (poți și scrie) | ☐ |
| „Generează devizul” (cu internet) | „Pompă de circulație 25-60 ×1” + „Manoperă instalator ×2”, prețurile din lista firmei | ☐ |
| Corectează o cantitate, șterge o linie, adaugă un articol din listă | Totalul cu TVA se recalculează | ☐ |
| Apasă „înapoi” fără să salvezi, apoi intră din nou în deviz | Modificările sunt păstrate |
| „Salvează devizul” | Revii la lucrare cu numărul de articole și totalul | ☐ |
| Repetă 5 fraze din testul de dictare | Notează în tabel câte sunt corecte (țintă: 12 din 15 corecte sau corectabile în 3 apăsări) | ☐ |

## D. Fără semnal (partea critică: P3)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| Pornește **modul avion**, apoi din lista de lucrări deschide a doua lucrare (de ex. Școala Lumina cu `tehnician2`) | Aplicația funcționează; bara scrie „Fără semnal” | ☐ |
| „Am ajuns”, poze, checklist, dictare (offline) | Merg; „Generează devizul” folosește potrivirea de pe telefon și marchează liniile „verifică” | ☐ |
| Semnătura clientului → Confirm | Lucrarea devine „Semnată”; bara arată „N de trimis” și textul „Nu ai semnal, dar datele sunt salvate pe telefon…” | ☐ |
| **Închide forțat aplicația** și redeschide-o (tot în avion) | Datele sunt păstrate, nimic pierdut | ☐ |
| Oprește modul avion | În câteva secunde bara arată „Conectat” fără „de trimis”; pe dashboard apar pozele, devizul, semnătura și starea „Semnată” | ☐ |

## E. Locația cu ecranul stins (P3)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| „Am ajuns” cu permisiunea „Permite tot timpul” | Notificare permanentă vizibilă | ☐ |
| Stinge ecranul 10 minute, mergi puțin cu telefonul | Pe dashboard, pătratul albastru se mișcă (la ~20 s) | ☐ |
| Repornește telefonul cu lucrarea „în lucru” și deschide aplicația | Urmărirea se reia (notificarea reapare) | ☐ |
| Semnezi lucrarea | Notificarea dispare; locația se oprește | ☐ |

## F. Patronul (P5 și P4)
| Pași | Rezultat așteptat | ✓ |
|---|---|---|
| „Devize de aprobat” → „Aprobă și trimite” | Lucrarea trece în „Facturată”, apare la „Neîncasate” | ☐ |
| Lucrarea fără factură → „Închide fără factură” | Starea „Finalizată”, dispare din devize | ☐ |
| Raportul clientului pe un alt telefon (din „Vezi raportul clientului”) | Se deschide fără cont, cu poze, deviz, semnătură | ☐ |
| „Plătește online (demo)” | Lucrarea devine „Încasată” și dispare de la „Neîncasate” | ☐ |
| Pe telefon, lucrarea facturată | Dispare din lista tehnicianului după sincronizare | ☐ |

## G. Probleme cunoscute de urmărit
- Pozele se trimit din fișierele telefonului: dacă telefonul curăță memoria cache înainte de sincronizare, poza apare „eșuată”. Raportați dacă se întâmplă.
- Dictarea offline depinde de pachetul de limbă română descărcat.
- După 30 de zile sau la schimbarea parolei, prima reautentificare cere internet.

## Regula de distanță (nou)
- [ ] La peste 200 m de adresă, „Am ajuns” arată „Ești prea departe de adresă” și lucrarea rămâne „Programată”.
- [ ] La sub 150 m de adresă, lucrarea pornește fără avertisment.
- [ ] Cu GPS-ul oprit, apare „Nu îți găsesc locația” și lucrarea nu pornește.
- [ ] P2 a rulat `sql/04_verifica_si_repara_stocarea.sql` și `sql/05_blocare_distanta.sql`.
(Detalii: `ghiduri/REGULA_DISTANTA.md`)
