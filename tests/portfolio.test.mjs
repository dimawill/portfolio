import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const contentDir = path.join(root, 'src/content/pocs');
const files = readdirSync(contentDir).filter((file) => file.endsWith('.md'));
const expectedCategories = [
  'solutions-architecture',
  'data-engineering',
  'ml-engineering',
  'ai-genai',
];

function frontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, 'PoC markdown must have YAML frontmatter');
  return match[1];
}

test('each portfolio category has at least one PoC', () => {
  assert.ok(files.length >= 4);
  const categories = files.map((file) => {
    const content = readFileSync(path.join(contentDir, file), 'utf8');
    return frontmatter(content).match(/^category:\s*(.+)$/m)?.[1];
  });
  for (const category of expectedCategories) {
    assert.ok(categories.includes(category), `missing PoC for ${category}`);
  }
});

test('PoC markdown includes required fields, narrative sections, and an existing image', () => {
  const fields = ['title', 'category', 'summary', 'awsServices', 'repoUrl', 'demoUrl', 'image', 'date'];
  for (const file of files) {
    const content = readFileSync(path.join(contentDir, file), 'utf8');
    const metadata = frontmatter(content);
    for (const field of fields) assert.match(metadata, new RegExp(`^${field}:`, 'm'), `${file} is missing ${field}`);
    for (const heading of ['Problem', 'Architecture', 'Results']) assert.match(content, new RegExp(`^## ${heading}$`, 'm'));
    const image = metadata.match(/^image:\s*(.+)$/m)?.[1];
    assert.ok(image?.startsWith('/images/'), `${file} image must be under public/images`);
    assert.ok(existsSync(path.join(root, 'public', image.slice(1))), `${file} references a missing image`);
  }
});

test('Astro build outputs the homepage and one generated detail page per PoC', () => {
  const homepage = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
  assert.match(homepage, /Dima Williams/);
  for (const label of ['Solutions Architecture', 'Data Engineering', 'ML Engineering', 'AI \/ GenAI']) {
    assert.ok(homepage.includes(label), `homepage is missing ${label}`);
  }
  for (const file of files) {
    const slug = file.replace(/\.md$/, '');
    const detail = readFileSync(path.join(root, `dist/pocs/${slug}/index.html`), 'utf8');
    const card = homepage.match(new RegExp(`<a class="project-card" href="[^"]*/pocs/${slug}/">([\\s\\S]*?)<\/a>`))?.[1];
    assert.ok(card, `${file} has no homepage card`);
    assert.doesNotMatch(detail, /PLACEHOLDER POC/);
    assert.doesNotMatch(card, /PLACEHOLDER POC/);
    assert.match(detail, /Problem/);
    assert.match(detail, /Architecture/);
    assert.match(detail, /Results/);
  }
});


test('PoC covers use architecture diagrams once and homepage cards keep SVG illustrations', () => {
  const covers = {
    'secure-serverless-api': '/images/PoC%201%20SERVERLESS%20notes%20API%20on%20AWS%20copy.png',
    'data-lake-quality-pipeline': '/images/architecture-poc2.png',
    'sagemaker-mlops-pipeline': '/images/architecture-poc3.png',
    'bedrock-rag-assistant': '/images/architecture-poc4.png',
    'realtime-payments-pipeline': '/images/architecture-poc5.png',
  };
  const homepage = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
  const base = process.env.PUBLIC_BASE_PATH || '/portfolio';
  const prefix = `${base.replace(/\/$/, '')}/`;
  for (const [slug, cover] of Object.entries(covers)) {
    const source = readFileSync(path.join(contentDir, `${slug}.md`), 'utf8');
    const metadata = frontmatter(source);
    assert.equal(metadata.match(/^cover:\s*(.+)$/m)?.[1], cover);
    assert.ok(existsSync(path.join(root, 'public', decodeURIComponent(cover.slice(1)))));
    assert.doesNotMatch(source.split('## Architecture')[1].split('## Results')[0], /!\[[^\]]*\]\([^)]*\)/);
    const detail = readFileSync(path.join(root, `dist/pocs/${slug}/index.html`), 'utf8');
    const coverMarkup = detail.match(/<div class="poc-cover">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(coverMarkup, `${slug} is missing its cover`);
    const imageUrl = `${prefix}${cover.slice(1)}`;
    assert.ok(coverMarkup.includes(`<a href="${imageUrl}" target="_blank" rel="noopener" aria-label="Open the architecture diagram full size in a new tab"><img src="${imageUrl}"`), `${slug} diagram must link to itself`);
    assert.ok(coverMarkup.includes(`alt="Architecture diagram for `), `${slug} needs descriptive diagram alt text`);
    assert.ok(detail.includes('Click the diagram to open it full size. <a href="' + imageUrl + '" target="_blank" rel="noopener">Open full size <span aria-hidden="true">↗</span></a>'), `${slug} needs a full-size caption link`);
    assert.equal(detail.match(/<img[^>]+architecture-poc[2345]\.png|<img[^>]+PoC%201%20SERVERLESS%20notes%20API%20on%20AWS%20copy\.png/g)?.length, 1);
    const card = homepage.match(new RegExp(`<a class="project-card" href="[^"]*/pocs/${slug}/">([\\s\\S]*?)<\/a>`))?.[1];
    assert.ok(card?.includes(`${metadata.match(/^image:\s*(.+)$/m)?.[1]}`), `${slug} card should use the SVG image field`);
  }
});

test('verified PoC page shows the deployment outcome without implying a hosted API', () => {
  const detail = readFileSync(path.join(root, 'dist/pocs/secure-serverless-api/index.html'), 'utf8');
  const repoUrl = 'https://github.com/dimawill/serverless-product-foundation';
  const repositoryButtons = [...detail.matchAll(/<a class="button button-primary" href="([^"]+)"/g)];
  assert.equal(repositoryButtons.filter((match) => match[1] === repoUrl).length, 1);
  assert.match(detail, /View repository/);
  assert.match(detail, /Deployed and smoke-tested on 2026-12-01/);
  assert.match(detail, /CRUD smoke test passed/);
  assert.match(detail, /no live API endpoint is hosted/);
  assert.match(detail, /Not yet measured/);
  assert.doesNotMatch(detail, /Pending deployment|This PoC is not deployed or hosted|Live demo/);
});

test('homepage links use Dima’s real contact and company URLs', () => {
  const homepage = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
  assert.match(homepage, /href="mailto:williams\.dima@gmail\.com"/);
  assert.match(homepage, /href="https:\/\/github\.com\/dimawill"/);
  assert.match(homepage, /href="https:\/\/www\.linkedin\.com\/in\/dima-williams\/"/);
  assert.match(homepage, /href="https:\/\/www\.cloudheightsolutions\.com\/"/);
  assert.doesNotMatch(homepage, /hello@example\.com|your-profile|your-username/);
});

test('Astro defaults target the dimawill GitHub Pages project URL and allow overrides', () => {
  const config = readFileSync(path.join(root, 'astro.config.mjs'), 'utf8');
  assert.match(config, /process\.env\.SITE_URL \|\| 'https:\/\/dimawill\.github\.io'/);
  assert.match(config, /process\.env\.PUBLIC_BASE_PATH \|\| '\/portfolio'/);
});

test('GitHub Pages deploy switches to a public CNAME when present', () => {
  const workflow = readFileSync(path.join(root, '.github/workflows/deploy.yml'), 'utf8');
  assert.ok(workflow.includes('if [[ -f public/CNAME ]];'));
  assert.ok(workflow.includes("export SITE_URL=\"https://$(tr -d '[:space:]' < public/CNAME)\""));
  assert.ok(workflow.includes('export PUBLIC_BASE_PATH="/"'));
});
