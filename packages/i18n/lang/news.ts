export type NewsLocale = 'ca' | 'gl' | 'eu' | 'de' | 'fr' | 'it'
export type NewsText = Record<NewsLocale, string>

export const NEWS_TR: Record<number, NewsText> = {
  66: {
    ca: "Novetat: pots denunciar i bloquejar qualsevol persona des dels xats i les llistes de membres, i enviar la denúncia també a la moderació de Bluesky. Mutual passa a ser un servei de Kripties Fundación i hem actualitzat les condicions i la política de privacitat: caldrà que les acceptis de nou.",
    gl: "Novidade: podes denunciar e bloquear calquera persoa desde os chats e as listas de membros, e enviar a denuncia tamén á moderación de Bluesky. Mutual pasa a ser un servizo de Kripties Fundación e actualizamos as condicións e a política de privacidade: terás que aceptalas de novo.",
    eu: "Berritasuna: edonor salatu eta blokea dezakezu txatetatik eta kideen zerrendetatik, eta salaketa Bluesky-ren moderazioari ere bidali. Mutual Kripties Fundación-en zerbitzua izango da eta baldintzak eta pribatutasun-politika eguneratu ditugu: berriz onartu beharko dituzu.",
    de: "Neu: Du kannst jede Person aus Chats und Mitgliederlisten melden und blockieren und die Meldung auch an die Moderation von Bluesky senden. Mutual ist jetzt ein Dienst von Kripties Fundación und wir haben die Nutzungsbedingungen und die Datenschutzerklärung aktualisiert: Du musst sie erneut akzeptieren.",
    fr: "Nouveau : tu peux signaler et bloquer n'importe qui depuis les discussions et les listes de membres, et envoyer aussi le signalement à la modération de Bluesky. Mutual devient un service de Kripties Fundación et nous avons mis à jour les conditions et la politique de confidentialité : tu devras les accepter de nouveau.",
    it: "Novità: puoi segnalare e bloccare chiunque dalle chat e dalle liste dei membri e inviare la segnalazione anche alla moderazione di Bluesky. Mutual diventa un servizio di Kripties Fundación e abbiamo aggiornato le condizioni e l'informativa sulla privacy: dovrai accettarle di nuovo."
  },
  65: {
    ca: "Novetat: més jocs i més clubs. Pantalla completa al Tapís, el Parchís i el Topo. Al Parchís pots triar la teva mascota com a fitxa i activar el mode automàtic si el teu rival triga a moure. Qui administra un club pot fixar un missatge, i els enllaços dels xats ja s'obren. En retar un mutual pots avisar també el grup «Juega con mutuals» o per Bluesky, i les partides pendents apareixen a Jocs.",
    gl: "Novidade: máis xogos e máis clubs. Pantalla completa no Tapiz, o Parchís e o Topo. No Parchís podes escoller a túa mascota como ficha e activar o modo automático se o teu rival tarda en mover. Quen administra un club pode fixar unha mensaxe, e as ligazóns dos chats xa se abren. Ao retar un mutual podes avisar tamén o grupo «Juega con mutuals» ou por Bluesky, e as partidas pendentes aparecen en Xogos.",
    eu: "Berritasuna: joko gehiago eta kluba gehiago. Pantaila osoa Oihalean, Parchísean eta Topon. Parchísean zure maskota aukera dezakezu fitxa gisa eta modu automatikoa aktibatu zure arerioa mugitzen astiro bada. Klub bat administratzen duenak mezu bat finka dezake, eta txatetako estekak orain irekitzen dira. Mutual bati erronka botatzean «Juega con mutuals» taldeari edo Bluesky bidez ere abisa diezaiokezu, eta zain dauden partidak Jokoetan ageri dira.",
    de: "Neu: mehr Spiele und mehr Clubs. Vollbild bei Teppich, Parchís und Topo. In Parchís kannst du deine Maskottchen als Figur wählen und den Automatikmodus einschalten, wenn dein Gegner lange braucht. Wer einen Club verwaltet, kann eine Nachricht anheften, und Links in Chats lassen sich jetzt öffnen. Wenn du einen Mutual herausforderst, kannst du auch die Gruppe «Juega con mutuals» oder ihn über Bluesky benachrichtigen, und offene Partien erscheinen unter Spiele.",
    fr: "Nouveau : plus de jeux et plus de clubs. Plein écran dans le Tapis, le Parchís et le Topo. Au Parchís, tu peux choisir ta mascotte comme pion et activer le mode automatique si ton adversaire tarde à jouer. Qui administre un club peut épingler un message, et les liens des discussions s'ouvrent désormais. En défiant un mutual, tu peux aussi prévenir le groupe « Juega con mutuals » ou passer par Bluesky, et les parties en attente apparaissent dans Jeux.",
    it: "Novità: più giochi e più club. Schermo intero nel Tappeto, nel Parchís e nel Topo. Nel Parchís puoi scegliere la tua mascotte come pedina e attivare la modalità automatica se il tuo avversario tarda a muovere. Chi amministra un club può fissare un messaggio, e i link delle chat ora si aprono. Quando sfidi un mutual puoi avvisare anche il gruppo «Juega con mutuals» o passare da Bluesky, e le partite in attesa compaiono in Giochi.",
  },
  61: {
    ca: "Novetat: el Parchís. Repta els teus mutuals des de la seva fitxa a Mutuals amb el botó Parchís, de dos a quatre jugadors: les places lliures les ocupen la Lola, en Pipo i la Mika. Cada jugada té 24 hores i t'avisem quan et toca. També pots jugar contra les màquines sota el mazo buit, al costat del Tapís. Cada fitxa és un personatge del vídeo de Mutual i la càmera s'hi acosta per veure-la saltar.",
    gl: "Novidade: o Parchís. Reta os teus mutuals desde a súa ficha en Mutuals co botón Parchís, de dous a catro xogadores: as prazas libres ocúpanas Lola, Pipo e Mika. Cada xogada ten 24 horas e avisámoste cando che toca. Tamén podes xogar contra as máquinas baixo o mazo baleiro, xunto ao Tapiz. Cada ficha é un personaxe do vídeo de Mutual e a cámara achégase para vela saltar.",
    eu: "Berritasuna: Parchísa. Bota erronka zure mutualei Mutualsen haien fitxatik Parchís botoiarekin, bi eta lau jokalari artean: leku libreak Lola, Pipo eta Mikak betetzen dituzte. Jokaldi bakoitzak 24 ordu ditu eta zure txanda denean abisatzen dizugu. Makinen aurka ere joka dezakezu pila hutsaren azpian, Oihalaren ondoan. Fitxa bakoitza Mutualen bideoko pertsonaia bat da eta kamera hurbiltzen da jauzika ikusteko.",
    de: "Neu: Parchís. Fordere deine Mutuals über ihre Karte in Mutuals mit dem Parchís-Knopf heraus, mit zwei bis vier Spielern: Freie Plätze übernehmen Lola, Pipo und Mika. Jeder Zug hat 24 Stunden, und wir sagen dir Bescheid, wenn du dran bist. Gegen die Computer kannst du auch unter dem leeren Stapel spielen, neben dem Teppich. Jede Figur stammt aus dem Mutual-Video, und die Kamera zoomt heran, wenn sie hüpft.",
    fr: "Nouveau : le Parchís. Défie tes mutuals depuis leur fiche dans Mutuals avec le bouton Parchís, de deux à quatre joueurs : les places libres vont à Lola, Pipo et Mika. Chaque coup a 24 heures et on te prévient quand c'est ton tour. Tu peux aussi jouer contre les machines sous la pioche vide, à côté de la Tapisserie. Chaque pion est un personnage de la vidéo de Mutual et la caméra zoome pour le voir sauter.",
    it: "Novità: il Parchís. Sfida i tuoi mutual dalla loro scheda in Mutuals con il pulsante Parchís, da due a quattro giocatori: i posti liberi vanno a Lola, Pipo e Mika. Ogni mossa ha 24 ore e ti avvisiamo quando tocca a te. Puoi anche giocare contro le macchine sotto il mazzo vuoto, accanto all'Arazzo. Ogni pedina è un personaggio del video di Mutual e la telecamera si avvicina per vederla saltare.",
  },
  60: {
    ca: "Novetat: el Tapís. Quan el mazo es queda sense perfils apareix un joc de fitxes numerades: ajunta les iguals fins a arribar a 2048. Es juga lliscant el dit o amb les fletxes del teclat, desa la partida i el rècord, i sona la música de Mutual en bucle (s'apaga amb el botó de so).",
    gl: "Novidade: o Tapiz. Cando o mazo se queda sen perfís aparece un xogo de fichas numeradas: xunta as iguais ata chegar a 2048. Xógase deslizando o dedo ou coas frechas do teclado, garda a túa partida e o teu récord, e soa a música de Mutual en bucle (apágase co botón de son).",
    eu: "Berritasuna: Oihala. Pila profilik gabe geratzen denean zenbakidun fitxen joko bat agertzen da: elkartu berdinak 2048ra iritsi arte. Hatza irristatuz edo teklatuko geziekin jolasten da, partida eta errekorra gordetzen ditu, eta Mutualen musika begizta batean jotzen du (soinu-botoiarekin isiltzen da).",
    de: "Neu: der Teppich. Wenn der Stapel keine Profile mehr hat, erscheint ein Spiel mit Zahlenkacheln: Verbinde gleiche Kacheln bis zur 2048. Gespielt wird per Wischen oder mit den Pfeiltasten. Spielstand und Bestwert werden gespeichert, und das Mutual-Thema läuft in Schleife (mit der Ton-Taste ausschaltbar).",
    fr: "Nouveau : la Tapisserie. Quand la pile n'a plus de profils, un jeu de tuiles numérotées apparaît : fusionne les tuiles identiques jusqu'à 2048. On joue en glissant le doigt ou avec les flèches du clavier ; la partie et le record sont sauvegardés, et le thème de Mutual tourne en boucle (coupe-le avec le bouton son).",
    it: "Novità: l'Arazzo. Quando il mazzo finisce i profili compare un gioco di tessere numerate: unisci quelle uguali fino a 2048. Si gioca scorrendo il dito o con le frecce della tastiera, salva partita e record, e il tema di Mutual suona in loop (si spegne con il pulsante audio).",
  },
  58: {
    ca: "Novetat: Clubs. Crea un club privat per afició, convida amb un enllaç de Mutual i admet qui vulguis. Cada club té el seu xat de grup a Bluesky i a Mutual s'hi comparteixen propostes. Per participar cal activar a Bluesky els missatges i les invitacions a xats de grup. També hem refet els textos de privadesa i condicions, ara en castellà i anglès.",
    gl: "Novidade: Clubs. Crea un club privado por afección, convida cunha ligazón de Mutual e admite a quen queiras. Cada club ten o seu chat de grupo en Bluesky e en Mutual compártense propostas. Para participar hai que activar en Bluesky as mensaxes e as invitacións a chats de grupo. Tamén refixemos os textos de privacidade e condicións, agora en castelán e inglés.",
    eu: "Berritasuna: Klubak. Sortu zaletasun baten inguruko klub pribatu bat, gonbidatu Mutualeko esteka batekin eta onartu nahi duzuna. Klub bakoitzak bere talde-txata du Blueskyn, eta Mutualen proposamenak partekatzen dira. Parte hartzeko, aktibatu Blueskyn mezuak eta talde-txateko gonbidapenak. Pribatutasun- eta baldintza-testuak ere berridatzi ditugu, orain gaztelaniaz eta ingelesez.",
    de: "Neu: Clubs. Gründe einen privaten Club rund um ein Hobby, lade mit einem Mutual-Link ein und nimm auf, wen du willst. Jeder Club hat seinen eigenen Bluesky-Gruppenchat, Vorschläge werden in Mutual geteilt. Zum Mitmachen aktiviere in Bluesky Nachrichten und Gruppenchat-Einladungen. Außerdem haben wir Datenschutz und Bedingungen neu geschrieben, jetzt auf Spanisch und Englisch.",
    fr: "Nouveau : les Clubs. Crée un club privé autour d'un loisir, invite avec un lien Mutual et accepte qui tu veux. Chaque club a sa discussion de groupe sur Bluesky, et les propositions se partagent dans Mutual. Pour participer, active dans Bluesky les messages et les invitations aux discussions de groupe. Nous avons aussi réécrit la politique de confidentialité et les conditions, désormais en espagnol et en anglais.",
    it: "Novità: i Club. Crea un club privato intorno a una passione, invita con un link di Mutual e ammetti chi vuoi. Ogni club ha la sua chat di gruppo su Bluesky e le proposte si condividono in Mutual. Per partecipare attiva su Bluesky i messaggi e gli inviti alle chat di gruppo. Abbiamo anche riscritto privacy e condizioni, ora in spagnolo e inglese."
  },
  57: {
    ca: "Novetat: les alertes són ara a la campana de dalt i s’agrupen per tipus. A Mutuals, llisca una targeta cap a l’esquerra per eliminar-la o cap a la dreta per denunciar. Els estats duren un dia, n’hi ha dos de nous (Estic tremolant i Vaig content) i sota el mazo apareix una tira amb els mutuals que han canviat d’estat. Els missatges admeten reaccions amb emoji.",
    gl: "Novidade: as alertas están agora na campá de arriba e agrúpanse por tipo. En Mutuals, esvara unha tarxeta á esquerda para eliminala ou á dereita para denunciar. Os estados duran un día, hai dous novos (Estou a tiritar e Vou alegre) e baixo o mazo aparece unha tira cos mutuals que cambiaron de estado. As mensaxes admiten reaccións con emoji.",
    eu: "Berritasuna: abisuak goiko txirrinan daude orain eta motaren arabera taldekatzen dira. Mutualsen, labaindu txartela ezkerrera kentzeko edo eskuinera salatzeko. Egoerak egun batez irauten dute, bi berri daude (Dardarka nago eta Pixka bat alai nabil) eta mazoaren azpian egoera aldatu duten mutualen zerrenda ageri da. Mezuek emoji bidezko erreakzioak onartzen dituzte.",
    de: "Neu: Die Hinweise sind jetzt in der Glocke oben und nach Art gruppiert. In Mutuals wischst du eine Karte nach links zum Entfernen oder nach rechts zum Melden. Status gelten einen Tag, es gibt zwei neue (Ich zittere vor Kälte und Ich bin angeheitert), und unter dem Stapel zeigt eine Leiste, welche Mutuals ihren Status geändert haben. Nachrichten unterstützen Emoji-Reaktionen.",
    fr: "Nouveau : les alertes sont désormais dans la cloche en haut et regroupées par type. Dans Mutuals, fais glisser une carte vers la gauche pour la supprimer ou vers la droite pour signaler. Les statuts durent un jour, il y en a deux nouveaux (Je grelotte et Je suis pompette) et, sous la pile, une bande montre les mutuals qui ont changé de statut. Les messages acceptent les réactions par emoji.",
    it: "Novità: gli avvisi sono ora nella campana in alto e raggruppati per tipo. In Mutuals, scorri una scheda a sinistra per eliminarla o a destra per segnalare. Gli stati durano un giorno, ce ne sono due nuovi (Sto tremando dal freddo e Sono brillo) e sotto il mazzo compare una striscia con i mutual che hanno cambiato stato. I messaggi accettano reazioni con emoji."
  },
  52: {
    ca: "Novetat: l’estat. Toca la icona de dalt, al costat de l’idioma, i tria com estàs (en la teva era feliç, on fire, en mode fantasma…). Els teus mutuals ho veuran a la teva targeta durant set dies. Si vols, el teu dibuix passeja com a mascota per la pantalla.",
    gl: "Novidade: o estado. Toca a icona de arriba, ao carón do idioma, e elixe como estás (na túa era feliz, on fire, en modo pantasma…). Os teus mutuals verano na túa tarxeta durante sete días. Se queres, o teu debuxo pasea como mascota pola pantalla.",
    eu: "Berritasuna: egoera. Ukitu goiko ikonoa, hizkuntzaren ondoan, eta aukeratu nola zauden (zure aro zoriontsuan, sutan, mamu moduan…). Zure mutualek zazpi egunez ikusiko dute zure txartelean. Nahi baduzu, zure marrazkia maskota gisa ibiliko da pantailan.",
    de: "Neu: der Status. Tippe oben auf das Symbol neben der Sprache und wähle, wie du dich fühlst (in deiner glücklichen Ära, on fire, im Geistermodus…). Deine Mutuals sehen es sieben Tage lang auf deiner Karte. Wenn du magst, läuft deine Zeichnung als Haustier über den Bildschirm.",
    fr: "Nouveau : le statut. Touche l’icône en haut, à côté de la langue, et choisis comment tu te sens (dans ton ère heureuse, on fire, en mode fantôme…). Tes mutuals le verront sur ta carte pendant sept jours. Si tu veux, ton dessin se promène comme une mascotte sur ton écran.",
    it: "Novità: lo stato. Tocca l’icona in alto, accanto alla lingua, e scegli come ti senti (nella tua era felice, on fire, in modalità fantasma…). I tuoi mutual lo vedranno sulla tua scheda per sette giorni. Se vuoi, il tuo disegno passeggia come mascotte sullo schermo."
  },
  50: {
    ca: "Novetat: el Toc. A Mutuals pots fer un toc a algú amb qui ja has fet mutual; la seva targeta puja a dalt i vibra en obrir. També hi ha sons (els pots treure als Ajustos), els suggeriments ara van a @mutual.app.leafplaza.eu i la llista d'idiomes està en ordre alfabètic.",
    gl: "Novidade: o Toque. En Mutuals podes darlle un toque a alguén con quen xa fixeches mutual; a súa tarxeta sobe arriba e vibra ao abrir. Tamén hai sons (podes quitalos en Axustes), as suxestións van agora a @mutual.app.leafplaza.eu e a lista de idiomas está en orde alfabética.",
    eu: "Berritasuna: Ukitua. Mutuals atalean mutual egin duzun norbaiti ukitu bat egin diezaiokezu; bere txartela gora igo eta bibratu egiten du irekitzean. Soinuak ere badaude (Ezarpenetan kendu ditzakezu), iradokizunak @mutual.app.leafplaza.eu kontura doaz orain eta hizkuntzen zerrenda ordena alfabetikoan dago.",
    de: "Neu: das Anstupsen. Bei Mutuals kannst du jemanden anstupsen, mit dem du schon ein Mutual hast; die Karte rückt nach oben und vibriert beim Öffnen. Es gibt jetzt auch Töne (in den Einstellungen abschaltbar), Vorschläge gehen an @mutual.app.leafplaza.eu und die Sprachliste ist alphabetisch sortiert.",
    fr: "Nouveau : le Coucou. Dans Mutuals, tu peux faire coucou à quelqu’un avec qui tu as déjà un mutual ; sa carte passe en haut et vibre à l’ouverture. Il y a aussi des sons (désactivables dans Réglages), les suggestions vont désormais à @mutual.app.leafplaza.eu et la liste des langues est classée par ordre alphabétique.",
    it: "Novità: il Tocco. In Mutuals puoi dare un tocco a qualcuno con cui hai già fatto mutual; la sua scheda sale in cima e vibra all’apertura. Ci sono anche i suoni (puoi disattivarli in Impostazioni), i suggerimenti vanno ora a @mutual.app.leafplaza.eu e l’elenco delle lingue è in ordine alfabetico."
  },
  45: {
    ca: "Les novetats es mostren traduïdes a tots els idiomes i als Ajustos pots tornar a veure la benvinguda.",
    gl: "As novidades móstranse traducidas a todos os idiomas e en Axustes podes volver ver a benvida.",
    eu: "Berrikuntzak hizkuntza guztietan itzulita ageri dira eta Ezarpenetan ongietorria berriro ikus dezakezu.",
    de: "Neuigkeiten werden in allen Sprachen angezeigt, und in den Einstellungen kannst du dir die Begrüßung noch einmal ansehen.",
    fr: "Les nouveautés sont affichées traduites dans toutes les langues et, dans Réglages, vous pouvez revoir la présentation de bienvenue.",
    it: "Le novità vengono mostrate tradotte in tutte le lingue e in Impostazioni puoi rivedere la presentazione iniziale."
  },
  44: {
    ca: "Mutual ja és disponible en alemany, català, basc, francès, gallec i italià, a més de castellà i anglès. Hi ha un selector d'idioma nou i, per defecte, fa servir el del teu navegador.",
    gl: "Mutual xa está en alemán, catalán, éuscaro, francés, galego e italiano, ademais de castelán e inglés. Hai un selector de idioma novo e, por defecto, usa o do teu navegador.",
    eu: "Mutual orain alemanez, katalanez, euskaraz, frantsesez, galegoz eta italieraz dago, gaztelaniaz eta ingelesez gain. Hizkuntza-hautatzaile berria dago eta, lehenespenez, zure nabigatzailearen hizkuntza erabiltzen du.",
    de: "Mutual gibt es jetzt auch auf Deutsch, Katalanisch, Baskisch, Französisch, Galicisch und Italienisch, zusätzlich zu Spanisch und Englisch. Es gibt ein neues Sprachmenü, und standardmäßig wird die Sprache deines Browsers verwendet.",
    fr: "Mutual est désormais disponible en allemand, catalan, basque, français, galicien et italien, en plus de l'espagnol et de l'anglais. Un nouveau sélecteur de langue est là et, par défaut, il utilise celle de votre navigateur.",
    it: "Mutual è ora disponibile in tedesco, catalano, basco, francese, galiziano e italiano, oltre a spagnolo e inglese. C'è un nuovo selettore di lingua e, per impostazione predefinita, usa quella del tuo browser."
  },
  43: {
    ca: "Nou primer pas en entrar, avís informatiu el dia 25 per confirmar que continues i enllaç a ATlas.",
    gl: "Novo primeiro paso ao entrar, aviso informativo o día 25 para confirmar que segues e ligazón a ATlas.",
    eu: "Sartzean lehen urrats berria, 25ean jarraitzen duzula berresteko informazio-abisua eta ATlaserako esteka.",
    de: "Neue Einstiegsschritte beim ersten Start, ein Hinweis am 25., um zu bestätigen, dass du bleibst, und ein Link zu ATlas.",
    fr: "Nouvelle première étape à l'arrivée, rappel informatif le 25 pour confirmer que vous restez, et lien vers ATlas.",
    it: "Nuovo primo passo all'ingresso, promemoria informativo il 25 per confermare che resti e link ad ATlas."
  },
  42: {
    ca: "El botó de Comunitats obre Colibri directament al navegador.",
    gl: "O botón de Comunidades abre Colibri directamente no navegador.",
    eu: "Komunitateak botoiak Colibri zuzenean nabigatzailean irekitzen du.",
    de: "Der Community-Button öffnet Colibri jetzt direkt im Browser.",
    fr: "Le bouton Communautés ouvre désormais Colibri directement dans le navigateur.",
    it: "Il pulsante Community ora apre Colibri direttamente nel browser."
  },
  41: {
    ca: "Nova secció «Comunitats» als Ajustos: club de lectura i club de música de Mutual. El primer llibre i el primer àlbum es trien entre totes les persones que hi participin. Els grups viuen a Colibri, una app externa i oberta d'AT Protocol. Entrada amb aprovació i només per a majors de 18 anys.",
    gl: "Nova sección «Comunidades» en Axustes: club de lectura e club de música de Mutual. O primeiro libro e o primeiro álbum escóllense entre todas as persoas que participen. Os grupos viven en Colibri, unha app externa e aberta de AT Protocol. Entrada con aprobación e só para maiores de 18 anos.",
    eu: "«Komunitateak» atal berria Ezarpenetan: Mutualen irakurketa-kluba eta musika-kluba. Lehen liburua eta lehen diskoa parte hartzen duten guztien artean aukeratzen dira. Taldeak Colibrin bizi dira, AT Protocoleko kanpoko aplikazio ireki batean. Sartzeko onarpena behar da eta 18 urtetik gorakoentzat soilik da.",
    de: "Neuer Bereich «Communitys» in den Einstellungen: der Mutual-Lesekreis und der Musikclub. Das erste Buch und das erste Album wählen alle Teilnehmenden gemeinsam. Die Gruppen laufen auf Colibri, einer externen, offenen AT-Protocol-App. Der Beitritt muss genehmigt werden und ist nur für Personen ab 18 Jahren.",
    fr: "Nouvelle section «Communautés» dans Réglages : le club de lecture et le club de musique de Mutual. Le premier livre et le premier album sont choisis par toutes les personnes qui participent. Les groupes vivent sur Colibri, une application externe et ouverte d'AT Protocol. Entrée sur approbation et réservée aux plus de 18 ans.",
    it: "Nuova sezione «Community» in Impostazioni: il club di lettura e il club di musica di Mutual. Il primo libro e il primo album vengono scelti da tutte le persone che partecipano. I gruppi vivono su Colibri, un'app esterna e aperta di AT Protocol. Ingresso con approvazione e solo per maggiorenni."
  },
  39: {
    ca: "La pestanya «Coincidències» passa a dir-se «Mutuals». La política de privacitat aclareix que el perfil de qui administra el servei es manté vigent automàticament.",
    gl: "A pestana «Coincidencias» pasa a chamarse «Mutuals». A política de privacidade aclara que o perfil de quen administra o servizo se mantén vixente automaticamente.",
    eu: "«Bat-etortzeak» fitxak «Mutuals» izena du orain. Pribatutasun-politikak argitzen du zerbitzua kudeatzen duenaren profilak automatikoki indarrean jarraitzen duela.",
    de: "Der Tab heißt jetzt «Mutuals». Die Datenschutzerklärung stellt klar, dass das Profil der Person, die den Dienst betreibt, automatisch gültig bleibt.",
    fr: "L'onglet s'appelle désormais «Mutuals». La politique de confidentialité précise que le profil de la personne qui administre le service reste automatiquement valide.",
    it: "La scheda ora si chiama «Mutuals». L'informativa sulla privacy chiarisce che il profilo di chi amministra il servizio resta valido automaticamente."
  },
  38: {
    ca: "Hem actualitzat la política de privacitat: ciutat d'ATlas, text de les denúncies i com s'ordena la baralla. En registrar-te només acceptes les condicions; la política és informativa. En esborrar el teu perfil també es desvincula el teu identificador de les teves denúncies.",
    gl: "Actualizamos a política de privacidade: cidade de ATlas, texto das denuncias e como se ordena a baralla. Ao rexistrarte aceptas só as condicións; a política é informativa. Ao borrar o teu perfil tamén se desvincula o teu identificador das túas denuncias.",
    eu: "Pribatutasun-politika eguneratu dugu: ATlaseko hiria, salaketen testua eta sorta nola ordenatzen den. Izena ematean baldintzak bakarrik onartzen dituzu; politika informatiboa da. Profila ezabatzean, zure identifikatzailea zure salaketetatik ere askatzen da.",
    de: "Wir haben die Datenschutzerklärung aktualisiert: ATlas-Stadt, Text der Meldungen und wie der Stapel sortiert wird. Bei der Registrierung akzeptierst du nur die Bedingungen; die Erklärung dient der Information. Wenn du dein Profil löschst, wird deine Kennung auch von deinen Meldungen gelöst.",
    fr: "Nous avons mis à jour la politique de confidentialité : ville d'ATlas, texte des signalements et façon dont la pioche est ordonnée. En vous inscrivant, vous acceptez seulement les conditions ; la politique est informative. En supprimant votre profil, votre identifiant est aussi dissocié de vos signalements.",
    it: "Abbiamo aggiornato l'informativa sulla privacy: città di ATlas, testo delle segnalazioni e come viene ordinato il mazzo. Registrandoti accetti solo le condizioni; l'informativa è informativa. Eliminando il tuo profilo, il tuo identificativo viene scollegato anche dalle tue segnalazioni."
  },
  37: {
    ca: "Denunciar: l'opció «Altres» admet un text i rebràs un avís quan es resolgui. Als Ajustos pots usar la teva ciutat d'ATlas per veure abans qui viu a prop. El filtre de la baralla ara és «Només el meu entorn».",
    gl: "Denunciar: a opción «Outro» admite un texto e recibirás un aviso cando se resolva. En Axustes podes usar a túa cidade de ATlas para ver antes quen vive preto. O filtro da baralla agora é «Só o meu contorno».",
    eu: "Salatzea: «Beste bat» aukerak testu bat onartzen du eta ebazten denean abisu bat jasoko duzu. Ezarpenetan zure ATlaseko hiria erabil dezakezu gertu bizi denari lehenago ikusteko. Sortaren iragazkia orain «Nire ingurua soilik» da.",
    de: "Melden: Die Option «Sonstiges» nimmt einen Text an, und du erhältst einen Hinweis, sobald die Meldung bearbeitet ist. In den Einstellungen kannst du deine ATlas-Stadt nutzen, um Menschen in der Nähe zuerst zu sehen. Der Filter im Stapel heißt jetzt «Nur mein Umfeld».",
    fr: "Signaler : l'option «Autre» accepte un texte et vous recevrez une alerte quand le signalement sera traité. Dans Réglages, vous pouvez utiliser votre ville d'ATlas pour voir d'abord les personnes proches. Le filtre de la pioche est désormais «Mon entourage seulement».",
    it: "Segnalare: l'opzione «Altro» accetta un testo e riceverai un avviso quando verrà risolta. In Impostazioni puoi usare la tua città di ATlas per vedere prima chi vive vicino. Il filtro del mazzo ora è «Solo la mia cerchia»."
  },
  36: {
    ca: "Ja pots ordenar les teves coincidències: prem «Ordena» i arrossega pel mànec o fes servir les fletxes. A la baralla, el filtre d'entorn queda més net.",
    gl: "Xa podes ordenar as túas coincidencias: preme «Ordenar» e arrastra polo asa ou usa as frechas. Na baralla, o filtro de contorno queda máis limpo.",
    eu: "Orain zure bat-etortzeak ordena ditzakezu: sakatu «Ordenatu» eta arrastatu heldulekutik edo erabili geziak. Sortan, ingurunearen iragazkia garbiagoa da.",
    de: "Du kannst deine Treffer jetzt sortieren: tippe auf «Sortieren» und ziehe am Griff oder nutze die Pfeile. Im Stapel ist der Umfeld-Filter außerdem aufgeräumter.",
    fr: "Vous pouvez désormais trier vos correspondances : touchez «Trier» et faites glisser la poignée ou utilisez les flèches. Dans la pioche, le filtre d'entourage est aussi plus net.",
    it: "Ora puoi ordinare le tue corrispondenze: tocca «Ordina» e trascina la maniglia o usa le frecce. Nel mazzo, il filtro della cerchia è anche più pulito."
  },
  35: {
    ca: "Nou botó per bloquejar una persona directament des de la seva targeta de la baralla, sense esperar a tenir coincidència. A més, millores de seguretat.",
    gl: "Novo botón para bloquear unha persoa directamente desde a súa tarxeta da baralla, sen esperar a ter coincidencia. Ademais, melloras de seguridade.",
    eu: "Botoi berria pertsona bat sortako txartelatik zuzenean blokeatzeko, bat-etortzea itxaron gabe. Gainera, segurtasun-hobekuntzak.",
    de: "Neuer Button, um eine Person direkt auf ihrer Karte im Stapel zu blockieren, ohne auf einen Treffer zu warten. Dazu Verbesserungen bei der Sicherheit.",
    fr: "Nouveau bouton pour bloquer une personne directement depuis sa carte de la pioche, sans attendre une correspondance. En plus, des améliorations de sécurité.",
    it: "Nuovo pulsante per bloccare una persona direttamente dalla sua scheda del mazzo, senza aspettare una corrispondenza. Inoltre, miglioramenti alla sicurezza."
  },
  33: {
    ca: "Nou filtre d'entorn a la baralla. Als Ajustos pots triar els idiomes en què vols comunicar-te i els països que vols veure primer.",
    gl: "Novo filtro de contorno na baralla. En Axustes podes escoller os idiomas nos que queres comunicarte e os países que queres ver primeiro.",
    eu: "Ingurunearen iragazki berria sortan. Ezarpenetan komunikatu nahi duzun hizkuntzak eta lehenik ikusi nahi dituzun herrialdeak aukera ditzakezu.",
    de: "Neuer Umfeld-Filter im Stapel. In den Einstellungen kannst du die Sprachen wählen, in denen du kommunizieren möchtest, und die Länder, die du zuerst sehen möchtest.",
    fr: "Nouveau filtre d'entourage dans la pioche. Dans Réglages, vous pouvez choisir les langues dans lesquelles vous voulez communiquer et les pays que vous voulez voir en premier.",
    it: "Nuovo filtro della cerchia nel mazzo. In Impostazioni puoi scegliere le lingue in cui vuoi comunicare e i paesi che vuoi vedere per primi."
  },
  32: {
    ca: "Les novetats d'Alertes ara surten ordenades per data, amb la més recent a dalt.",
    gl: "As novidades de Alertas saen agora ordenadas por data, coa máis recente arriba.",
    eu: "Abisuetako berrikuntzak orain dataren arabera ordenatuta ageri dira, berriena goian.",
    de: "Die Neuigkeiten unter Hinweise erscheinen jetzt nach Datum sortiert, die neueste zuoberst.",
    fr: "Les nouveautés d'Alertes s'affichent désormais triées par date, la plus récente en haut.",
    it: "Le novità di Avvisi ora compaiono ordinate per data, con la più recente in alto."
  },
  31: {
    ca: "Nou «Fes-ne el teu crush» a Mutuals: tria una persona i, si ella també et tria a tu, les vostres targetes queden fixades a dalt. Noves aficions: xerrar, pesca, naturisme, muntanya i furgoneta camper.",
    gl: "Novo «Faino crush» en Mutuals: escolle unha persoa e, se ela tamén te escolle a ti, as vosas tarxetas quedan fixadas arriba. Novas afeccións: conversar, pesca, naturismo, montaña e furgoneta camper.",
    eu: "«Egin crush» berria Mutualsen: aukeratu pertsona bat eta, hark zu ere aukeratzen bazaitu, zuen txartelak goian finkatuta geratzen dira. Zaletasun berriak: txateatzea, arrantza, naturismoa, mendia eta furgoneta-bizimodua.",
    de: "Neu: «Zum Crush machen» bei Mutuals. Wähle eine Person, und wenn sie dich auch wählt, werden eure Karten oben angeheftet. Neue Hobbys: Chatten, Angeln, Freikörperkultur, Berge und Campervan-Leben.",
    fr: "Nouveau «En faire mon crush» dans Mutuals : choisissez une personne et, si elle vous choisit aussi, vos cartes restent épinglées en haut. Nouveaux loisirs : discuter, pêche, naturisme, montagne et vie en van.",
    it: "Nuovo «Fanne il tuo crush» in Mutuals: scegli una persona e, se anche lei sceglie te, le vostre schede restano fissate in alto. Nuovi hobby: chattare, pesca, naturismo, montagna e vita in furgone."
  },
  29: {
    ca: "A Mutuals pots proposar una o dues activitats per compartir amb aquella persona, i ella veurà quines has triat.",
    gl: "En Mutuals podes propoñer unha ou dúas actividades para compartir con esa persoa, e ela verá cales escolliches.",
    eu: "Mutualsen pertsona horrekin partekatzeko jarduera bat edo bi proposa ditzakezu, eta hark ikusiko du zeintzuk aukeratu dituzun.",
    de: "Bei Mutuals kannst du ein bis zwei Aktivitäten vorschlagen, die ihr gemeinsam unternehmen könntet, und die Person sieht, welche du gewählt hast.",
    fr: "Dans Mutuals, vous pouvez proposer une ou deux activités à partager avec cette personne, et elle verra lesquelles vous avez choisies.",
    it: "In Mutuals puoi proporre una o due attività da condividere con quella persona, e lei vedrà quali hai scelto."
  },
  28: {
    ca: "Nova secció Alertes amb els teus avisos, i una animació de càrrega nova.",
    gl: "Nova sección Alertas cos teus avisos, e unha animación de carga nova.",
    eu: "Abisuak atal berria zure abisuekin, eta kargatze-animazio berria.",
    de: "Neuer Bereich Hinweise mit deinen Mitteilungen und eine neue Ladeanimation.",
    fr: "Nouvelle section Alertes avec vos avis, et une nouvelle animation de chargement.",
    it: "Nuova sezione Avvisi con le tue notifiche e una nuova animazione di caricamento."
  },
  27: {
    ca: "Les fitxes mostren si aquella persona et segueix i si us seguiu mútuament.",
    gl: "As fichas mostran se esa persoa te segue e se vos seguides mutuamente.",
    eu: "Fitxek erakusten dute pertsona hori zure jarraitzailea den eta elkar jarraitzen duzuen.",
    de: "Die Karten zeigen, ob diese Person dir folgt und ob ihr euch gegenseitig folgt.",
    fr: "Les fiches indiquent si cette personne vous suit et si vous vous suivez mutuellement.",
    it: "Le schede mostrano se quella persona ti segue e se vi seguite a vicenda."
  },
  24: {
    ca: "Ara pots triar als Ajustos entre avisos instantanis o agrupats tres vegades al dia.",
    gl: "Agora podes escoller en Axustes entre avisos instantáneos ou agrupados tres veces ao día.",
    eu: "Orain Ezarpenetan abisu berehalakoak edo egunean hiru aldiz multzokatutakoak aukera ditzakezu.",
    de: "In den Einstellungen kannst du jetzt zwischen sofortigen Hinweisen und dreimal täglich gebündelten wählen.",
    fr: "Vous pouvez désormais choisir dans Réglages entre des alertes instantanées ou groupées trois fois par jour.",
    it: "Ora puoi scegliere in Impostazioni tra avvisi immediati o raggruppati tre volte al giorno."
  }
}
