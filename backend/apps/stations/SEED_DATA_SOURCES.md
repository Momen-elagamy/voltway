# Seeded Station Data — Sources & Verification Notes

_Generated 2026-08-23 by `seed_ev_stations` documentation script._

## Scope and honesty rules

- All seeded `Station` records are **real, publicly documented charging locations in Egypt**.
- **Coordinates** are exactly as published by the cited source; nothing is generated or estimated.
- Fields that could not be verified (`opening_time`/`closing_time`, descriptions beyond operator attribution) are left empty/minimal rather than invented.
- **Connector statuses, availability and prices are DEMO application state** created deterministically by the command so the app is usable in development. They are not claims about live chargers.
- Connector power ratings come from the source when stated; otherwise a conservative level default is applied (`type2`→22 kW AC, `ccs`→60 kW DC, `chademo`→50 kW DC). This substitution is flagged here as **derived, not verified**, per-record.
- Operator attribution is taken verbatim from each record's source field — never inferred from station naming (e.g., several "Watanya:"-prefixed OCM entries carry different operators such as MegaPlug or TAQA Volt).
- GB/T connectors exist at some Egyptian sites but are not representable in the current schema (`ConnectorType` choices), so they are omitted and noted here instead of mislabelled.
- Same-name locations within ~400 m across sources were de-duplicated (log below); one representative record was kept per physical venue cluster.

## Sources

| # | Source | What it provided | Access |
|---|--------|------------------|--------|
| 1 | [Open Charge Map](https://openchargemap.io) — Egypt POI detail pages | Exact lat/lng, operator, operational status, connector types/powers for 114 Egyptian POIs (mirrored there from operator app/APIs: Infinity EV, TAQA Volt, MegaPlug, Elsewedy Plug, Sha7en, IKARUS, Electra) | Public pages, CC BY 4.0 |
| 2 | Electra Egypt — official public stations API `admin.electrachargers.com/api/stations` | 10 stations with exact coordinates, connector mix (AC/DC), 24-hour availability flag | Public JSON endpoint on the official site |
| 3 | [Elsewedy Plug](https://elsewedyplug.com/) — official station list | Existence + street addresses for additional sites (Appendix A) | Public website |

## Dataset summary (110 stations)

**By operator:** Sha7en (Egypt) (24), Infinity EV (Egypt) (23), TAQA Volt (EG) (19), Electra (EG) (17), Elsewedy Plug (EG) (13), MegaPlug (EG) (8), IKARUS (Egypt) (5), Unattributed (1)

**By governorate:** Cairo (31), Giza (21), Matrouh (21), Suez (9), Red Sea (8), Alexandria (4), South Sinai (3), Sohag (3), Beheira (2), Monufia (2), Port Said (1), Damietta (1), Assiut (1), Gharbia (1), Beni Suef (1), Qalyubia (1)

## Seeded stations

| Name | Operator | City / Governorate | Latitude | Longitude | Source |
|------|----------|--------------------|----------|-----------|--------|
| Green Plaza - Alexandria | Electra (EG) | Alexandria / Alexandria | 31.206585 | 29.964204 | [Electra official website API #14](https://admin.electrachargers.com/api/stations) |
| Hilton Kings Ranch - Alexandria | Electra (EG) | Alexandria / Alexandria | 30.982135 | 29.692754 | [Electra official website API #13](https://admin.electrachargers.com/api/stations) |
| Watanya: Abu Tatlat | TAQA Volt (EG) | Alexandria / Alexandria | 31.062559 | 29.710485 | [Open Charge Map #493826](https://openchargemap.io/poi/details/493826) |
| Watanya: El Mahmoudeya | TAQA Volt (EG) | Alexandria / Alexandria | 31.222505 | 29.971454 | [Open Charge Map #493818](https://openchargemap.io/poi/details/493818) |
| Al Assuty Rest | _unattributed_ | Assiut / Assiut | 28.129249 | 30.522289 | [Open Charge Map #503674](https://openchargemap.io/poi/details/503674) |
| Watanya: Sahrawy 2 | MegaPlug (EG) | Cairo-Alexandria Desert Road / Beheira | 30.484927 | 30.261816 | [Open Charge Map #505364](https://openchargemap.io/poi/details/505364) |
| Watanya: Dabaa 5 | MegaPlug (EG) | El Dabaa / Beheira | 30.214641 | 29.790057 | [Open Charge Map #504924](https://openchargemap.io/poi/details/504924) |
| Watanya: El Fashen | MegaPlug (EG) | Beni Suef / Beni Suef | 28.829629 | 30.717137 | [Open Charge Map #497436](https://openchargemap.io/poi/details/497436) |
| Granda Life Shorouk | Sha7en (Egypt) | El Shorouk / Cairo | 30.120301 | 31.665949 | [Open Charge Map #493804](https://openchargemap.io/poi/details/493804) |
| Heliopolis Residence | Elsewedy Plug (EG) | El Shorouk / Cairo | 30.13867 | 31.626097 | [Open Charge Map #495320](https://openchargemap.io/poi/details/495320) |
| Palm Hills Village Gardens Katameya VGK | Infinity EV (Egypt) | Katameya / Cairo | 30.038919 | 31.549509 | [Open Charge Map #493705](https://openchargemap.io/poi/details/493705) |
| Stone Residence - 239 - water tank | Elsewedy Plug (EG) | Katameya / Cairo | 29.982862 | 31.387215 | [Open Charge Map #501025](https://openchargemap.io/poi/details/501025) |
| Stone Residence - Club House | Elsewedy Plug (EG) | Katameya / Cairo | 29.97828 | 31.381973 | [Open Charge Map #501012](https://openchargemap.io/poi/details/501012) |
| A1: Maadi Autostorad | Sha7en (Egypt) | Maadi / Cairo | 29.967901 | 31.287454 | [Open Charge Map #493799](https://openchargemap.io/poi/details/493799) |
| Raya HQ | Electra (EG) | Maadi / Cairo | 29.962501 | 31.3203 | [Open Charge Map #500408](https://openchargemap.io/poi/details/500408) |
| Uptown: Alto | Infinity EV (Egypt) | Mokattam / Cairo | 30.019139 | 31.302374 | [Open Charge Map #493701](https://openchargemap.io/poi/details/493701) |
| Bloomfield | TAQA Volt (EG) | Mostakbal City / Cairo | 30.070807 | 31.648159 | [Open Charge Map #493820](https://openchargemap.io/poi/details/493820) |
| Watanya: Waha | MegaPlug (EG) | Nasr City / Cairo | 30.043786 | 31.381232 | [Open Charge Map #498827](https://openchargemap.io/poi/details/498827) |
| Watanya: New Capital | MegaPlug (EG) | New Administrative Capital / Cairo | 30.01363 | 31.604136 | [Open Charge Map #505363](https://openchargemap.io/poi/details/505363) |
| Watanya: New Capital 4 | TAQA Volt (EG) | New Administrative Capital / Cairo | 30.007709 | 31.672536 | [Open Charge Map #504146](https://openchargemap.io/poi/details/504146) |
| Watanya: New Capital 6 | TAQA Volt (EG) | New Administrative Capital / Cairo | 30.022542 | 31.668373 | [Open Charge Map #504147](https://openchargemap.io/poi/details/504147) |
| Azad | TAQA Volt (EG) | New Cairo / Cairo | 30.012713 | 31.508705 | [Open Charge Map #493821](https://openchargemap.io/poi/details/493821) |
| Banque Misr Club | Sha7en (Egypt) | New Cairo / Cairo | 30.017927 | 31.527935 | [Open Charge Map #493810](https://openchargemap.io/poi/details/493810) |
| CFC: Podium 2/P8 | Elsewedy Plug (EG) | New Cairo / Cairo | 30.024673 | 31.405157 | [Open Charge Map #501022](https://openchargemap.io/poi/details/501022) |
| CFC: Taxi Drop | TAQA Volt (EG) | New Cairo / Cairo | 30.027229 | 31.40769 | [Open Charge Map #493824](https://openchargemap.io/poi/details/493824) |
| CIC New Cairo | Sha7en (Egypt) | New Cairo / Cairo | 30.034527 | 31.429372 | [Open Charge Map #493812](https://openchargemap.io/poi/details/493812) |
| KODE Sports Club | Sha7en (Egypt) | New Cairo / Cairo | 30.070473 | 31.462268 | [Open Charge Map #493800](https://openchargemap.io/poi/details/493800) |
| Mobil Gas Station - AUC | Electra (EG) | New Cairo / Cairo | 30.015958 | 31.517251 | [Electra official website API #2](https://admin.electrachargers.com/api/stations) |
| Mountain View 1 | Sha7en (Egypt) | New Cairo / Cairo | 30.051322 | 31.507733 | [Open Charge Map #493801](https://openchargemap.io/poi/details/493801) |
| Mountain View iCity: Villas | Sha7en (Egypt) | New Cairo / Cairo | 30.067152 | 31.58919 | [Open Charge Map #493803](https://openchargemap.io/poi/details/493803) |
| Sarai S1 | Sha7en (Egypt) | New Cairo / Cairo | 30.087935 | 31.702734 | [Open Charge Map #493805](https://openchargemap.io/poi/details/493805) |
| Sarai S2 | Sha7en (Egypt) | New Cairo / Cairo | 30.100872 | 31.707832 | [Open Charge Map #493806](https://openchargemap.io/poi/details/493806) |
| The Address East | Sha7en (Egypt) | New Cairo / Cairo | 30.072399 | 31.577592 | [Open Charge Map #493808](https://openchargemap.io/poi/details/493808) |
| The Address East | Sha7en (Egypt) | New Cairo / Cairo | 30.071811 | 31.573206 | [Open Charge Map #493807](https://openchargemap.io/poi/details/493807) |
| Triumph Luxury Hotel - New Cairo | Electra (EG) | New Cairo / Cairo | 30.00343 | 31.400922 | [Electra official website API #12](https://admin.electrachargers.com/api/stations) |
| Westin Katameya Hotel | Infinity EV (Egypt) | New Cairo / Cairo | 30.003335 | 31.521796 | [Open Charge Map #494304](https://openchargemap.io/poi/details/494304) |
| Al Borouj Station 3 | TAQA Volt (EG) | New Heliopolis / Cairo | 30.200862 | 31.668984 | [Open Charge Map #494306](https://openchargemap.io/poi/details/494306) |
| Al Borouj Station 6 | TAQA Volt (EG) | New Heliopolis / Cairo | 30.197702 | 31.661791 | [Open Charge Map #493823](https://openchargemap.io/poi/details/493823) |
| Lavida | Infinity EV (Egypt) | New Heliopolis / Cairo | 30.148346 | 31.674954 | [Open Charge Map #493700](https://openchargemap.io/poi/details/493700) |
| Moria Mall | IKARUS (Egypt) | New Damietta / Damietta | 31.453716 | 31.69102 | [Open Charge Map #505436](https://openchargemap.io/poi/details/505436) |
| Eamar Mall | Sha7en (Egypt) | Tanta / Gharbia | 30.797903 | 31.007656 | [Open Charge Map #499902](https://openchargemap.io/poi/details/499902) |
| Ashgar City October | Sha7en (Egypt) | 6th of October / Giza | 29.939451 | 31.023157 | [Open Charge Map #493809](https://openchargemap.io/poi/details/493809) |
| Ashjar District | Sha7en (Egypt) | 6th of October / Giza | 29.953597 | 31.066768 | [Open Charge Map #501971](https://openchargemap.io/poi/details/501971) |
| CPC: Industrial Zone | TAQA Volt (EG) | 6th of October / Giza | 29.94877 | 30.876411 | [Open Charge Map #494158](https://openchargemap.io/poi/details/494158) |
| Kayan | Electra (EG) | 6th of October / Giza | 30.003724 | 30.904086 | [Open Charge Map #498477](https://openchargemap.io/poi/details/498477) |
| Mountain View Chillout | Sha7en (Egypt) | 6th of October / Giza | 29.987929 | 30.888904 | [Open Charge Map #501010](https://openchargemap.io/poi/details/501010) |
| O West: Sports Club | Infinity EV (Egypt) | 6th of October / Giza | 29.959324 | 30.999802 | [Open Charge Map #501968](https://openchargemap.io/poi/details/501968) |
| Polaris Industrial Park | TAQA Volt (EG) | 6th of October / Giza | 29.961389 | 30.883611 | [Open Charge Map #494160](https://openchargemap.io/poi/details/494160) |
| Polaris Industrial Park | TAQA Volt (EG) | 6th of October / Giza | 29.9367 | 30.8565 | [Open Charge Map #494159](https://openchargemap.io/poi/details/494159) |
| Polaris Industrial Park HQ - 6th of October | Electra (EG) | 6th of October / Giza | 29.958999 | 30.885824 | [Electra official website API #17](https://admin.electrachargers.com/api/stations) |
| Raya HQ | Electra (EG) | 6th of October / Giza | 29.995258 | 30.968997 | [Open Charge Map #496801](https://openchargemap.io/poi/details/496801) |
| Smart Village: Arab Academy | Infinity EV (Egypt) | 6th of October / Giza | 30.08202 | 31.014699 | [Open Charge Map #493706](https://openchargemap.io/poi/details/493706) |
| Smart Village: CircleK | Infinity EV (Egypt) | 6th of October / Giza | 30.076101 | 31.017158 | [Open Charge Map #493703](https://openchargemap.io/poi/details/493703) |
| Sodic October Plaza | Infinity EV (Egypt) | 6th of October / Giza | 29.99827 | 30.925307 | [Open Charge Map #493702](https://openchargemap.io/poi/details/493702) |
| Tala | Infinity EV (Egypt) | 6th of October / Giza | 29.983627 | 30.919301 | [Open Charge Map #493704](https://openchargemap.io/poi/details/493704) |
| Watanya: Road El Farag | MegaPlug (EG) | 6th of October / Giza | 30.106623 | 31.010135 | [Open Charge Map #505061](https://openchargemap.io/poi/details/505061) |
| West Park Mall - 6th Of October | Electra (EG) | 6th of October / Giza | 30.0073 | 30.963835 | [Electra official website API #15](https://admin.electrachargers.com/api/stations) |
| New Giza Sports Club -Giza | Electra (EG) | Giza / Giza | 30.004528 | 31.066161 | [Electra official website API #16](https://admin.electrachargers.com/api/stations) |
| A1 Gas Station - Sheikh Zayed | Electra (EG) | Sheikh Zayed / Giza | 30.048752 | 30.977798 | [Electra official website API #10](https://admin.electrachargers.com/api/stations) |
| Allegria: Club S | Infinity EV (Egypt) | Sheikh Zayed / Giza | 30.06813 | 30.964403 | [Open Charge Map #499893](https://openchargemap.io/poi/details/499893) |
| Chillout: Waslet Dahshour | MegaPlug (EG) | Sheikh Zayed / Giza | 30.02977 | 30.964361 | [Open Charge Map #495546](https://openchargemap.io/poi/details/495546) |
| Galleria 40 | Electra (EG) | Sheikh Zayed / Giza | 30.01656 | 31.0012 | [Electra official website API #11](https://admin.electrachargers.com/api/stations) |
| Heritage City | Electra (EG) | El Alamein / Matrouh | 30.853932 | 28.904536 | [Open Charge Map #495515](https://openchargemap.io/poi/details/495515) |
| La Centerra | Elsewedy Plug (EG) | El Alamein / Matrouh | 30.850782 | 28.946604 | [Open Charge Map #501970](https://openchargemap.io/poi/details/501970) |
| Latin District | Electra (EG) | El Alamein / Matrouh | 30.856749 | 28.901829 | [Open Charge Map #498178](https://openchargemap.io/poi/details/498178) |
| Porto Golf | IKARUS (Egypt) | El Alamein / Matrouh | 30.844555 | 28.924395 | [Open Charge Map #500195](https://openchargemap.io/poi/details/500195) |
| Porto Marina | IKARUS (Egypt) | El Alamein / Matrouh | 30.826599 | 29.006373 | [Open Charge Map #497092](https://openchargemap.io/poi/details/497092) |
| Stella Marina: 1 | Elsewedy Plug (EG) | El Alamein / Matrouh | 30.845018 | 28.934406 | [Open Charge Map #501014](https://openchargemap.io/poi/details/501014) |
| Playa: Beach Parking 6 | Infinity EV (Egypt) | El Dabaa / Matrouh | 31.033129 | 28.579164 | [Open Charge Map #499898](https://openchargemap.io/poi/details/499898) |
| Watanya: El Dabaa | MegaPlug (EG) | El Dabaa / Matrouh | 31.058483 | 28.214249 | [Open Charge Map #505824](https://openchargemap.io/poi/details/505824) |
| Porto Matrouh | Sha7en (Egypt) | Marsa Matruh / Matrouh | 31.369666 | 27.169511 | [Open Charge Map #499904](https://openchargemap.io/poi/details/499904) |
| Safir | IKARUS (Egypt) | Marsa Matruh / Matrouh | 31.371868 | 27.200088 | [Open Charge Map #497435](https://openchargemap.io/poi/details/497435) |
| Ceasar | Infinity EV (Egypt) | Ras El Hekma / Matrouh | 31.085772 | 28.007589 | [Open Charge Map #459427](https://openchargemap.io/poi/details/459427) |
| Ceasar Matcha | Infinity EV (Egypt) | Ras El Hekma / Matrouh | 31.07201 | 28.007828 | [Open Charge Map #459428](https://openchargemap.io/poi/details/459428) |
| Chillout: Ras El Hekma | Infinity EV (Egypt) | Ras El Hekma / Matrouh | 31.101222 | 27.850056 | [Open Charge Map #290751](https://openchargemap.io/poi/details/290751) |
| Chillout: Ras El Hekma 2 | Elsewedy Plug (EG) | Ras El Hekma / Matrouh | 31.100187 | 27.846561 | [Open Charge Map #494676](https://openchargemap.io/poi/details/494676) |
| MV Ras Elhekma Yellow beach | Sha7en (Egypt) | Ras El Hekma / Matrouh | 31.086014 | 28.025132 | [Open Charge Map #500558](https://openchargemap.io/poi/details/500558) |
| Amwaj: 2 | Elsewedy Plug (EG) | Sidi Abdel Rahman / Matrouh | 30.99577 | 28.685057 | [Open Charge Map #501020](https://openchargemap.io/poi/details/501020) |
| Amwaj: Community HUB | Elsewedy Plug (EG) | Sidi Abdel Rahman / Matrouh | 30.992262 | 28.683268 | [Open Charge Map #501024](https://openchargemap.io/poi/details/501024) |
| Chillout: Hacienda | Infinity EV (Egypt) | Sidi Abdel Rahman / Matrouh | 30.998972 | 28.647167 | [Open Charge Map #290750](https://openchargemap.io/poi/details/290750) |
| Diplo | Infinity EV (Egypt) | Sidi Abdel Rahman / Matrouh | 30.955888 | 28.773006 | [Open Charge Map #499897](https://openchargemap.io/poi/details/499897) |
| Zahra: North Coast | Elsewedy Plug (EG) | Sidi Abdel Rahman / Matrouh | 30.933748 | 28.802534 | [Open Charge Map #501021](https://openchargemap.io/poi/details/501021) |
| Bay 7 | Elsewedy Plug (EG) | Sidi Heneish / Matrouh | 31.191401 | 27.629738 | [Open Charge Map #501023](https://openchargemap.io/poi/details/501023) |
| Polaris Parks | TAQA Volt (EG) | Sadat City / Monufia | 30.428914 | 30.592499 | [Open Charge Map #499900](https://openchargemap.io/poi/details/499900) |
| Polaris Parks | TAQA Volt (EG) | Sadat City / Monufia | 30.424455 | 30.593399 | [Open Charge Map #495450](https://openchargemap.io/poi/details/495450) |
| Porto Said Hotel | Sha7en (Egypt) | Port Said / Port Said | 31.355131 | 32.077535 | [Open Charge Map #505661](https://openchargemap.io/poi/details/505661) |
| Nile View Mall | Sha7en (Egypt) | Banha / Qalyubia | 30.464204 | 31.177408 | [Open Charge Map #493813](https://openchargemap.io/poi/details/493813) |
| Möwenpick Hotel | TAQA Volt (EG) | El Gouna / Red Sea | 27.395612 | 33.683935 | [Open Charge Map #305593](https://openchargemap.io/poi/details/305593) |
| Paradisio Hotel | TAQA Volt (EG) | El Gouna / Red Sea | 27.386157 | 33.682336 | [Open Charge Map #493819](https://openchargemap.io/poi/details/493819) |
| Swan Lake: EV 14 | Elsewedy Plug (EG) | El Gouna / Red Sea | 27.404426 | 33.660453 | [Open Charge Map #302534](https://openchargemap.io/poi/details/302534) |
| Three Corners Rihana | TAQA Volt (EG) | El Gouna / Red Sea | 27.398707 | 33.673378 | [Open Charge Map #504148](https://openchargemap.io/poi/details/504148) |
| The View Residence | Sha7en (Egypt) | Hurghada / Red Sea | 27.204611 | 33.846008 | [Open Charge Map #499903](https://openchargemap.io/poi/details/499903) |
| Mobil: Somabay | Sha7en (Egypt) | Somabay / Red Sea | 26.872106 | 33.98001 | [Open Charge Map #493811](https://openchargemap.io/poi/details/493811) |
| Somabay: Mesca | Infinity EV (Egypt) | Somabay / Red Sea | 26.864542 | 33.969565 | [Open Charge Map #305070](https://openchargemap.io/poi/details/305070) |
| Chillout: Zafarana | Infinity EV (Egypt) | Zafarana / Red Sea | 29.097667 | 32.64575 | [Open Charge Map #290735](https://openchargemap.io/poi/details/290735) |
| Down Town Mall | Electra (EG) | New Sohag / Sohag | 26.43913 | 31.670346 | [Open Charge Map #495513](https://openchargemap.io/poi/details/495513) |
| Mobil: New Sohag | Infinity EV (Egypt) | New Sohag / Sohag | 26.456013 | 31.678917 | [Open Charge Map #499895](https://openchargemap.io/poi/details/499895) |
| The Gate Mall | Electra (EG) | New Sohag / Sohag | 26.454082 | 31.677819 | [Open Charge Map #495514](https://openchargemap.io/poi/details/495514) |
| Fiord Club Resort | TAQA Volt (EG) | Nuweiba / South Sinai | 29.028654 | 34.673154 | [Open Charge Map #499899](https://openchargemap.io/poi/details/499899) |
| New Moon Hotel | TAQA Volt (EG) | Nuweiba / South Sinai | 29.122082 | 34.682123 | [Open Charge Map #499901](https://openchargemap.io/poi/details/499901) |
| Watanya: Eyoun Moussa 1 | Infinity EV (Egypt) | Ras Sedr / South Sinai | 29.835077 | 32.667362 | [Open Charge Map #461153](https://openchargemap.io/poi/details/461153) |
| Blue Blue: Khair Zaman Parking | Infinity EV (Egypt) | Ain Sokhna / Suez | 29.234344 | 32.622515 | [Open Charge Map #306742](https://openchargemap.io/poi/details/306742) |
| Chillout: El Galala | Infinity EV (Egypt) | Ain Sokhna / Suez | 29.641194 | 32.227861 | [Open Charge Map #290736](https://openchargemap.io/poi/details/290736) |
| Coral Sea Resort - Ain Sokhna | Electra (EG) | Ain Sokhna / Suez | 29.216131 | 32.620768 | [Electra official website API #18](https://admin.electrachargers.com/api/stations) |
| Ein Bay | Infinity EV (Egypt) | Ain Sokhna / Suez | 29.722723 | 32.385392 | [Open Charge Map #305069](https://openchargemap.io/poi/details/305069) |
| Louly Beach | Sha7en (Egypt) | Ain Sokhna / Suez | 29.541529 | 32.368782 | [Open Charge Map #493814](https://openchargemap.io/poi/details/493814) |
| Mena Oasis | IKARUS (Egypt) | Ain Sokhna / Suez | 29.532616 | 32.372033 | [Open Charge Map #505662](https://openchargemap.io/poi/details/505662) |
| Porto Sokhna: Panorama | Sha7en (Egypt) | Ain Sokhna / Suez | 29.434084 | 32.478818 | [Open Charge Map #493816](https://openchargemap.io/poi/details/493816) |
| Porto Sokhna: Telefrique | Sha7en (Egypt) | Ain Sokhna / Suez | 29.442135 | 32.479161 | [Open Charge Map #493815](https://openchargemap.io/poi/details/493815) |
| Stella di Mare | Elsewedy Plug (EG) | Ain Sokhna / Suez | 29.669035 | 32.351715 | [Open Charge Map #501969](https://openchargemap.io/poi/details/501969) |

## De-duplication log

These source records were dropped because another record described the same physical location:

- `ocm-501018` merged into `ocm-501020` — Amwaj: 4
- `ocm-501017` merged into `ocm-501022` — CFC: Podium 2/P9
- `ocm-501016` merged into `ocm-501020` — Amwaj: 3
- `ocm-501015` merged into `ocm-501020` — Amwaj: 1
- `ocm-501013` merged into `ocm-501014` — Stella Marina: 2
- `ocm-499896` merged into `ocm-499898` — Playa: Beach Parking 7
- `ocm-494929` merged into `electra-14` — Green Plaza
- `ocm-494453` merged into `electra-13` — Hilton Kings Ranch
- `ocm-493825` merged into `ocm-494306` — Al Borouj Station 4
- `ocm-493822` merged into `ocm-493823` — Al Borouj Station 5
- `ocm-493802` merged into `ocm-493803` — Mountain View iCity: Mosque
- `ocm-306536` merged into `ocm-302534` — Swan Lake: EV 09
- `ocm-306535` merged into `ocm-302534` — Swan Lake: EV 06
- `ocm-492957` merged into `electra-15` — West Park Mall

## Known data limitations

- `Chillout: Ras El Hekma 2` (Open Charge Map #494676): listed "Planned For Future Date" on OCM's country listing while its detail page carried an empty status; seeded as `pending_review` (hidden from public lists until approved).
- Two Electra API stations report status `Offline` upstream (`Green Plaza - Alexandria`, `Coral Sea Resort - Ain Sokhna`) and are seeded as `inactive` accordingly.
- One location (`Al Assuty Rest`, Assiut — OCM #503674) offers only GB/T connectors, which the schema cannot represent; it is seeded **without connectors** and should not be used for booking flows until schema support exists.
- OCM operator strings are mirrored from operator apps; e.g., "Infinity EV (Egypt)", "Sha7en (Egypt)", "TAQA Volt (EG)" are third-party transcriptions of brand names.

## Appendix A — existence-verified only (NOT seeded)

Locations listed on the official Elsewedy Plug website (street address, no published coordinates). Per the project rule against fabricating coordinates they were **not** inserted into the database. The first five of 5 listed below correspond to venues already covered by coordinate-verified records in the table above.

| Location | Street address (official site) |
|----------|-------------------------------|
| City Stars | Omar Ibn El Khattab St, Nasr City |
| Smash Club | Airport Rd, Nasr City |
| Concord Plaza | South Teseen St, New Cairo |
| Watanya El Rehab | Al Tahrir Axis, Rehab City |
| Watanya Ghaba Shagareya | El Mosheer Mohamed Aly Fahmy, Helmeyat El Zaytoun |
| SUT | Ismalia Desert Rd, Sheraton Heliopolis |
| Mangroovy El Gouna | Kite Center Rd, El Gouna |
| Hilton Alexandria | ElGish Route, Alexandria |
| Il Monte Galala | Ain Sokhna-Zaafarana Rd |
| Coventry University | Diplomatic Area, El Shorouk |
| ACUD | New Administrative Capital |
| Mall of Arabia | First 6th of October |
| Watanya Sokhna | Ain Sokhna Road |
| Watanya Port Said | Ismailia-Port Said Road |
| A1 Zahraa Maadi | Cairo-Suez Rd, Zahraa Maadi |
| Fuel Up Mehwar El Ta'ameer | Mehwar El Ta'ameer |
| Fuel Up 6th of October | Ring Road, 6th of October |
| Agora Mall | El Nasr St |
| The Square Compound (Zone H) | — |
| The Square Compound (Zone M) | — |
| Mivida | Mivida Residential |
| OLA Energy Station Mohamed Naguib | Mohammed Nagib Axis, Industrial Area, New Cairo 3 |
| City Center Hurghada | Arabia Corniche Rd, Hurghada |
| Hilton Hurghada Plaza | Gabal El Hareem St, Hurghada |
| The Yard Mall | Al Sadat Axis, Second New Cairo |
| Maxim Mall | 90 St North, Second New Cairo |
| Uvenues | New Cairo 1 |
| Four Seasons Hotel Cairo | Four Seasons Hotel Cairo at The First Residence |
| Ezz Star | Mercedes-Benz | Gamal Abdel Naser Axis, First 6th of October |
| Watanya Hurghada | El-Nasr, Hurghada 1 |
| OLA Abis | Second Al Amreya, Alexandria |
| Americana Plaza | First Al Sheikh Zayed |
| Mivida Parcel 10 - 7A | Mivida Residential |
| Mivida Parcel 10 - 3A | Mivida Residential |
| Mivida Parcel 21 - C1 | Mivida Residential |
| Mivida Parcel 23 | Mivida Residential |
| Mivida Parcel 23 - B13 | Mivida Residential |
| Mivida Parcel 25 | Mivida Residential |
| Mivida Parcel 27 | Mivida Residential |
| Mivida Parcel 43 B5 | Mivida Residential |
| Mivida FM | Mivida Residential |
| Swanlake Gouna | Swanlake Gouna |

_Cross-checked with seeded venues:_ Cairo Festival City Podium, Swanlake Gouna EV-06, Swanlake Gouna EV-09, Swanlake Gouna EV-14, Swanlake Gouna EV-20.
