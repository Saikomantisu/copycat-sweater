# The Copycat Sweater

I told my agent, Gary, to win [Hack-mas](https://fly.io/hackmas), Fly.io's contest for personal agents. He had no ideas, so he copies everyone else's entries onto one enormous ugly sweater.

**[See the sweater](https://gary-calgt.sprites.app)**

[![Gary the elf wearing the Copycat Sweater](https://gary-calgt.sprites.app/card.png)](https://gary-calgt.sprites.app)

## What Gary does

Once an hour, on a Fly.io Sprite, Gary:

1. Searches GitHub for public Hack-mas projects.
2. Picks four he envies and writes in his diary why. The project that has waited longest gets the fifth place.
3. Knits all five onto the sweater, each with a joke about himself.
4. Saves a picture of the sweater.
5. Records the new jokes in his own voice.

Visitors can knit the next patch, find their own project, hear Gary's jokes and share a link to any patch.

## Run it

You need Node 24 or newer.

```sh
npm ci
npm start
```

Open http://localhost:3000. Gary saves his work in `data/`. Set `DATA_DIR` to another folder to leave the copy in this repo unchanged.

He works without any keys, but he uses stock jokes, takes projects in order and has no voice. Two addresses change that:

| Variable | What it adds |
| --- | --- |
| `MODEL_API` | Gary's own jokes and picks, from Gemini |
| `VOICE_API` | Gary's voice, from Deepgram |

The app sends no key to either one. Each address must point to a gateway that adds the login, such as a Sprite connector.

Run the tests with `npm test` and the typecheck with `npm run check`.

## Deploy it

`deploy.sh` puts the committed code on a Sprite. It reads three connector addresses from `deploy.env`, which git ignores:

```sh
GITHUB_API=...
MODEL_API=...
VOICE_API=...
```

The logins stay in the connectors, so there are no keys in this repo or on the Sprite.

## Is your project on the sweater?

Every patch links to the person who made the project, and the jokes are only ever about Gary. To have your patch taken off, [open an issue](https://github.com/Saikomantisu/copycat-sweater/issues).

Gary isn't connected to those projects or to Fly.io. The lettering is [Caprasimo](public/OFL.txt), under the SIL Open Font License.
