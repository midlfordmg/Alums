// Дополняет подпись данными из новой ссылки, не трогая написанное вручную
const TAGS_LINE = /^\s*#[\p{L}\p{N}_@]+(\s+#[\p{L}\p{N}_@]+)*\s*$/u;
const CREDIT_LINE = /^(?:by (.+) \| )?from ((?:Danbooru|Pixiv|X)(?:\s*,\s*(?:Danbooru|Pixiv|X))*)$/i;
const LINK_LINE = /^https?:\/\/\S+$/;

// Разные написания ссылки на одну и ту же работу дают один ключ
function linkKey(link) {
    const work = link.match(/(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/i);
    if (work) return "x:" + work[1];
    const art = link.match(/pixiv\.net\/(?:\w+\/)?artworks\/(\d+)/i);
    if (art) return "pixiv:" + art[1];
    return link.trim().replace(/\/+$/, "").toLowerCase();
}

const hasLink = (text, link) => text.split(/\s+/).some(word => linkKey(word) === linkKey(link));

// Значения из списков «через запятую», без повторов (регистр не важен)
function unique(lists) {
    const found = new Map();
    for (const name of lists.flatMap(list => (list || "").split(",")).map(n => n.trim()).filter(Boolean)) {
        if (!found.has(name.toLowerCase())) found.set(name.toLowerCase(), name);
    }
    return [...found.values()];
}

// Несколько строк «by … | from …» превращаются в одну
function joinCredits(lines) {
    const parts = lines.map(line => line.trim().match(CREDIT_LINE));
    const artists = unique(parts.map(p => p[1]));
    const sites = unique(parts.map(p => p[2]));
    return (artists.length ? `by ${artists.join(", ")} | ` : "") + `from ${sites.join(", ")}`;
}

function mergeCaption(text, post) {
    if (!text.trim()) return post.text;
    text = text.replace(/#Arknights_Endfield(?![\p{L}\p{N}_])/giu, "#Endfield"); // в постах, собранных раньше
    const blocks = text.trim().split(/\n\s*\n/).map(b => b.split("\n"));
    const tags = new Set((text.match(/#[\p{L}\p{N}_]+/gu) || []).map(t => t.toLowerCase()));
    const isNew = (tag) => !tags.has(tag.split("@")[0].toLowerCase());
    const characters = post.characters.filter(isNew);
    const franchises = post.franchises.filter(isNew);

    // Блоки из одних хештегов: сначала персонажи, за ними франшизы
    const tagBlocks = blocks.filter(b => b.every(line => TAGS_LINE.test(line)));
    let characterBlock = tagBlocks[0];
    let franchiseBlock = tagBlocks[1];
    if (tagBlocks.length === 1) {
        const only = characterBlock.join(" ").toLowerCase().split(/\s+/);
        const isFranchise = post.franchises.some(f => only.includes(f.toLowerCase()))
            || characterBlock.some(line => line.trim().split(/\s+/).length > 1);
        if (isFranchise) [characterBlock, franchiseBlock] = [undefined, characterBlock];
    }

    const firstCredit = () => {
        const i = blocks.findIndex(b => b.some(line => CREDIT_LINE.test(line.trim()) || LINK_LINE.test(line.trim())));
        return i < 0 ? blocks.length : i;
    };
    if (characters.length) {
        if (characterBlock) characterBlock.push(...characters);
        else blocks.splice(franchiseBlock ? blocks.indexOf(franchiseBlock) : firstCredit(), 0, characters);
    }
    if (franchises.length) {
        if (franchiseBlock) franchiseBlock[franchiseBlock.length - 1] += " " + franchises.join(" ");
        else blocks.splice(firstCredit(), 0, [franchises.join(" ")]);
    }

    // Автор и сайт собираются в одну строку на месте первой из имеющихся
    const isCredit = (line) => CREDIT_LINE.test(line.trim());
    const credit = joinCredits([...blocks.flat().filter(isCredit), post.credit]);
    let target = blocks.findIndex(b => b.some(isCredit));
    if (target >= 0) {
        const line = blocks[target].findIndex(isCredit);
        blocks.forEach((b, i) => { blocks[i] = b.filter(l => !isCredit(l)); });
        blocks[target].splice(line, 0, credit);
    } else {
        blocks.splice(firstCredit(), 0, [credit]);
    }

    // Новая ссылка добавляется под уже имеющимися
    if (!hasLink(text, post.link)) {
        const isLink = (line) => LINK_LINE.test(line.trim());
        const block = blocks.findLast(b => b.some(isLink));
        if (block) block.splice(block.findLastIndex(isLink) + 1, 0, post.link);
        else blocks.push([post.link]);
    }

    return blocks.filter(b => b.length).map(b => b.join("\n")).join("\n\n");
}
