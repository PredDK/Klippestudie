# Klippestudie

Klippestudie er en videoeditor, der kører i browseren. Du skal ikke installere noget. Den er lavet til at redigere videoer til TikTok, Reels, Shorts, YouTube og andre sociale medier.

Hele programmet ligger i én fil, `index.html`. Videoerne bliver behandlet lokalt på din egen computer, så intet bliver uploadet nogen steder hen. Siden kontakter heller ikke Google, når den åbner. Skrifttyper hentes først fra Google Fonts, når en tekst bruger dem, og du kan slå det helt fra under **Projekt → Privatliv**.

## Sådan bruger du den

1. Åbn `index.html` i Chrome eller Edge på en PC.
2. Upload eller træk dine videoer, billeder og din musik ind.
3. Redigér og eksportér som MP4.

Du kan også lægge den på GitHub Pages. Gå til **Settings → Pages**, og vælg branchen `main` som kilde. Så kan editoren åbnes fra et link.

## Windows-program med grafikkort

Klippestudie findes også som et rigtigt Windows-program. Det bruger grafikkortet (NVIDIA NVENC, AMD AMF eller Intel Quick Sync) gennem FFmpeg til at lave den færdige video, og det kan lave H.264, HEVC og AV1, også bredere end 4096 pixels.

**Sådan installerer du det**

1. Gå til **Releases** til højre på GitHub-siden, og hent den nyeste `Klippestudie-Setup-….exe`.
2. Kør filen. Windows viser en advarsel, fordi programmet ikke er signeret: klik **Flere oplysninger** og derefter **Kør alligevel**.
3. Åbn Klippestudie fra skrivebordet eller startmenuen.

I programmet står der øverst, hvilket grafikkort og hvilken encoder der bruges. Videoer gemmes direkte på disken, og projektet gemmes automatisk ligesom i browseren.

Installationsfilen bygges automatisk af GitHub Actions, hver gang `index.html` eller mappen `desktop/` ændres. Koden til programmet ligger i `desktop/`.

**Selv bygge programmet**

```
cd desktop
npm install
npm start       # kør programmet (læg ffmpeg.exe i desktop/ffmpeg/)
npm run dist    # lav installationsfilen i desktop/dist/
```

## Funktioner

- **Tidslinje:** du kan trimme, dele (S), ændre rækkefølgen, ændre hastigheden og klippe start og slut til afspilningshovedet (Q og W).
- **Snap:** kanter og afspilningshovedet hænger fast i hinanden. Du kan flytte ét billede ad gangen og hoppe mellem klip-kanterne.
- **Video som lag:** du kan flytte og zoome videoen i billedet og vælge, hvilket udsnit der skal vises. Den del, der falder udenfor, vises svagt rundt om billedet.
- **Formater:** 9:16, 4:5, 1:1, 16:9, 4:3, 3:4, 2:3 og 21:9. Lærredet kan også tilpasses videoen, eller du kan vælge en brugerdefineret størrelse.
- **Tekst:** 59 Google-skrifttyper og 14 færdige stilarter. Du kan bruge kontur, skygge, glød, baggrundsboks, farveovergang og bogstavafstand.
- **Elementer:** 16 figurer, blandt andet en statuslinje, der vokser mens videoen spiller. Der er også hurtige elementer som navneskilt og abonnér-knap, 36 emoji-stickers og billeder eller logoer som overlay.
- **Animationer:** lag kan flyve ind og ud fra alle sider. Der er også pop, bounce, stomp, rotation, sløring, skrivemaskine og ord for ord, samt gentagne bevægelser som puls, svæv og vrik.
- **Sømløst loop:** ét klik får slutningen til at glide blødt over i starten, så et Short eller Reel looper uden synligt hop. Findes under **Effekter** og på det første klip. Knappen **↻ Gentag** (L) afspiller forhåndsvisningen i ring, så du kan se overgangen.
- **Effekter:** 18 effekter, fx zoom-punch, rystelse, glitch, VHS, filmkorn og lyslæk, og 6 overgange mellem klip.
- **Lyd:** du kan udskifte lydsporet og trække lyden ud af et videoklip. Videoklip og video-lag kan fade lyden ind og ud uden at billedet fader. Der er 7 musikstile og 20 lydeffekter, som laves i browseren og er fri til brug.
- **Filtre og farver:** filtre, lysstyrke, kontrast og mætning, fade ind og ud samt sløret baggrund.
- **Video oven på video:** en video kan lægges som et lag oven på en anden (billede-i-billede) med egen lyd, trim, form, kant og animation.
- **Sikre zoner:** hjælpelinjer for TikTok, Reels og Shorts viser, hvor platformen dækker billedet. Målene er omtrentlige.
- **Gem projekt:** projektet og filerne gemmes automatisk i browseren og hentes igen, når siden åbnes.
- **Eksport:** MP4 i 720p, 1080p, 1440p eller 4K. Den hurtige eksport regner videoen ud billede for billede med WebCodecs. Den klassiske eksport i realtid bruges som reserve.

## Genveje

| Tast | Funktion |
|---|---|
| Mellemrum | Afspil / pause |
| S | Del ved afspilningshovedet |
| Q / W | Klip start / slut til afspilningshovedet |
| L | Gentag afspilning til/fra |
| ← / → | Ét billede frem eller tilbage (Shift: 1 sek) |
| ↑ / ↓ | Forrige / næste klip-kant |
| Ctrl+Z / Ctrl+Y | Fortryd / gentag |
| Ctrl+D | Dupliker |
| Delete | Slet valgt |

## Begrænsninger

- Den hurtige eksport virker med MP4- og MOV-filer, som browseren kan afkode. Ellers bruges den klassiske eksport, som tager lige så lang tid som videoen og kræver, at fanen er åben og synlig. Det samme gælder, hvis et klip med ændret hastighed har lyd på.
- Projektet gemmes kun i den browser på den computer, hvor det er lavet.
- Den virker bedst i Chrome og Edge. Nogle iPhone-videoer i HEVC-format kan ikke åbnes i alle browsere.
