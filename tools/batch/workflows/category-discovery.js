export const meta = {
  name: 'motodle-category-discovery',
  description: 'Map unused Motodle catalog models to their real Wikimedia Commons categories (read-only API lookups)',
  phases: [{ title: 'Discover', detail: 'one agent per 30 models: pick exact Commons categories', model: 'sonnet' }],
}
// args: { dir, chunks: ['d01', ...] }
const SCHEMA = {
  type: 'object',
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          modelId: { type: 'string' },
          categories: { type: 'string', description: 'Exact Commons category titles ("Category:..."), one per line, copied verbatim from API output; "" if none fits' },
          note: { type: 'string', description: 'One short line: why these, or why none; "" if obvious' },
        },
        required: ['modelId', 'categories'],
      },
    },
  },
  required: ['results'],
}
const prompt = name => `You are mapping motorcycle catalog entries to Wikimedia Commons categories for a daily motorbike photo guessing game. Photos fetched from the categories you return will later be shown to players with the catalog entry as the ANSWER, so a category that holds a different model, a different generation outside the catalog years, or a mixed bag is harmful. Precision beats recall: when unsure, leave it out and say so in note.
RAILS: read-only. Agents modify no files and run no git. The only network access allowed is HTTP GET to https://commons.wikimedia.org/w/api.php with curl, always with the header -A 'motodle/0.1 (https://playmotodle.com; homelab hobby project) curl', at most one request per second, and at most about 120 requests in total.
Read ${args.dir}/${name}.json. It is a JSON array of catalog models: modelId, make, model (catalog display name), aliases, years ([first, last] model years; null = unknown or still on sale), guessed (the naive category title) and hits (a Commons category search for "<make> <model>": title, files = number of files directly in it, subcats = number of subcategories).
For EVERY model in the file return the Commons categories whose files are photographs of exactly that model:
1. Accept a category only when its title names this model (spacing, hyphen and capitalisation differences are fine: "GPZ 900 R" = "GPZ900R", "R 80 G/S" = "R80G/S"). A combined catalog entry such as "Tiger 800/900" or "ZRX1100/1200" covers each named member, so include each member's category.
2. Variant, generation and by-year subcategories count when they are the same model inside the catalog years (for example "Honda CB750 K2", "1975 Honda CB750", "Yamaha MT-09 SP"). Check subcategories when a good category has subcats > 0: api.php?action=query&list=categorymembers&cmtitle=<title>&cmtype=subcat&cmlimit=50&format=json — then get file counts with action=query&titles=<A|B|C>&prop=categoryinfo&format=json. One level down is enough.
3. Exclude: a different model that shares words (Ninja ZX-9R is not a GPZ900R; RD400 is not an RD350; Tracer 900 is not an MT-09), a sibling the catalog lists separately, a revived or earlier namesake outside the catalog years, and categories about racing teams, riders, people, films, engines, parts, details, logos, brochures, advertisements, toys or scale models, police or military fleets, or sidecar outfits.
4. If hits is empty or nothing fits, try up to three alternative searches of your own (spacing or hyphen variants, an alias, the model name without the make, a factory code): api.php?action=query&generator=search&gsrnamespace=14&gsrlimit=10&gsrsearch=<urlencoded>&prop=categoryinfo&format=json. Many catalog entries simply have no Commons category; "" is a normal answer.
5. Return only titles you saw verbatim in the file or in API output, starting with "Category:", and only those with files > 0. Never construct a title from memory. Put one title per line in categories; "" if none.
Return one result for every modelId in the file, in file order.`

phase('Discover')
const out = await parallel(args.chunks.map(name => () =>
  agent(prompt(name), { label: `discover:${name}`, phase: 'Discover', model: 'sonnet', effort: 'medium', schema: SCHEMA })
    .then(r => ({ name, results: (r && r.results) || null }))))
const rows = []
out.forEach((o, i) => {
  if (!o || !o.results) { log(`${args.chunks[i]} FAILED — no data`); return }
  rows.push(...o.results)
})
log(`${rows.length} models answered, ${rows.filter(r => r.categories && r.categories.trim()).length} with categories`)
return { rows }
