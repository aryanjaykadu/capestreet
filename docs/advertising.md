# Ads on Cape Street

How to put a company's ad in the app, count it, and take it down.

## Before the first paid ad

- **Hosting.** [Vercel's terms](https://vercel.com/legal/terms) say the free Hobby plan is for personal or non-commercial use. Paid ads are commercial, so move to a paid plan first.
- **Logs.** The counts live in Vercel's logs, and those don't last long. See "Counting" below.
- **Privacy notes.** They have to say that ads can appear in the app. Check they do.

## Add a campaign

1. **Read the ad and open the page it links to.** The code catches obvious words. It can't spot a lie.
2. **For a financial product, look up the registration number** on the regulator's own website. Don't trust a screenshot. Copy the legal warning word for word. In India, brokers aren't allowed to add or drop a word of it.
3. **Save the picture** in `public/sponsors/`, with a simple name like `acme-pens.webp`. Use a square one, about 1,000 pixels wide and under 200 KB, with the main thing in the middle.
4. **Add the campaign** to `public/sponsors.json`. Copy the example below, and put a comma between campaigns.
5. **Check it.** Run `npx vitest run tests/ads.test.ts`. If something is wrong, it tells you which campaign and why.
6. **Publish** the way you publish any change.
7. **Look at it.** Open the app as someone over 13 who isn't a member, with a time zone in the right country. Then tap the button and make sure the right page opens.

The file is public. Don't put prices, names or notes in it.

### The example

This isn't a real company, and this copy never loads.

```json
{
  "campaigns": [
    {
      "id": "example-notebooks",
      "company": "Example Notebooks",
      "headline": "Write it down and you'll remember it",
      "lines": ["Squared paper for sums.", "Plain paper for plans."],
      "button": "See the notebooks",
      "url": "https://www.example.com/notebooks",
      "colours": { "back": "#1F4E46", "text": "#FFFFFF" },
      "picture": "/sponsors/example-notebooks.webp",
      "places": ["learn", "results", "reward"],
      "start": "2027-01-10",
      "end": "2027-02-09",
      "countries": ["IN"],
      "weight": 1,
      "perDay": 3,
      "category": "shops"
    }
  ]
}
```

| Field | What it means |
| --- | --- |
| `id` | A short name for the logs: small letters, numbers and hyphens. Never reuse one. |
| `company`, `headline`, `button` | Up to 32, 60 and 24 characters. |
| `lines` | One or two, up to 90 characters each. |
| `url` | Must start with `https://`. |
| `colours` | The background, and the words on it. They have to be easy to read together. |
| `picture` | Optional. Without one, the card shows the company's first letter. |
| `places` | Any of `learn`, `results`, `arcade`, `trade`, `feed`, `reward`. |
| `start`, `end` | The first and last day, both included. |
| `countries` | Codes like `IN`, `US`, `GB`. Leave it out for everywhere. |
| `weight` | 1 to 10. A 2 is shown twice as often as a 1. |
| `perDay` | The most times one person sees it in a day, 1 to 10. |
| `category` | `books`, `courses`, `software`, `events`, `jobs`, `shops`, `causes`, `banking`, `broker`, `funds`, `insurance`, `loans`, `crypto`. |
| `warning`, `licence` | Needed for the last six categories. Always shown on the ad. |

A campaign with any mistake is left out whole. That includes a misspelled field, so an ad for India can't end up everywhere by accident.

## Take one down

Delete it from the file and publish. Its links stop working straight away. Devices fetch the list once a day, so some people may see the card until they next open the app on a new day.

## Counting

Open the project in Vercel, choose **Logs**, and search for `[ad]`. There are two kinds of line:

```
[ad] visit 2027-01-12 example-notebooks learn 1
[ad] seen 2027-01-12 example-notebooks learn 3
```

`visit` means someone tapped through. `seen` means a device showed the ad that many times. Add up the last number for each campaign and place. Days on `seen` lines are the person's own, and days on `visit` lines are in UTC.

- A card counts once half of it has been on screen for a full second.
- A reward spot counts when it's been watched to the end.
- Known robots don't count as visits, and one network address counts for at most ten visits in ten minutes. The address is held in memory for that and never written down by us.

**Copy the numbers out often.** [Vercel keeps logs](https://vercel.com/docs/logs/runtime) for 1 hour on Hobby, 1 day on Pro, and 30 days with Observability Plus. A paid plan can also send logs somewhere permanent with a drain. Set that up before you promise a company a number.

### What the counts can't tell you

- Who saw an ad, or how many different people did.
- Views from phones that never came back online.
- Whether every number is honest. The totals come from people's devices, and a determined person could send false ones. Treat them as a good estimate, compare them with visits, and ask the company what its own site saw for `utm_source=capestreet`.

## Who never sees an ad

Under-13s and members. For under-13s the list isn't even fetched. Financial products only go to people who said they're 18 or over.

## Google ads in empty spaces

Set both `VITE_ADSENSE_CLIENT` and `VITE_ADSENSE_SLOT`, then publish. The slot is a fixed 320 by 100 display unit. Nothing from Google loads without both. Ads are asked for as non-personalised, at most six a day. They stay off in the EU, the UK and nearby countries, where Google wants a consent tool we don't have, and inside the phone apps, where Google doesn't allow them.

## The page for companies

Send companies this link: `https://capestreet.vercel.app/#advertise`. It opens for anyone, even before they've joined. Its button opens the form in `.github/ISSUE_TEMPLATE/advertise.yml`.

## What we won't run

The list lives in `src/ads/rules.ts` as `NEVER`. The page shows it and the checker uses it, so they can't disagree.
