const replacements: FileReplacement[] = [
  {
    filePath: "node_modules/typescript/lib/lib.es5.d.ts",
    replacementGroups: [
      {
        sectionPattern: /interface DataView<[\w\W]+declare var DataView:/,
        replacements: [
          {
            pattern: /^/,
            replacement: `type SizedDataView<ByteLength extends number> = DataView<ArrayBufferLike, ByteLength>;\n\n`,
          },
          {
            pattern: `interface DataView<TArrayBuffer extends ArrayBufferLike = ArrayBufferLike> {`,
            replacement: `interface DataView<TArrayBuffer extends ArrayBufferLike = ArrayBufferLike, ByteLength extends number = number> {`,
          },
          {
            pattern: `readonly byteLength: number;`,
            replacement: `readonly byteLength: ByteLength;`,
          },
          {
            pattern: `new <TArrayBuffer extends ArrayBufferLike & { BYTES_PER_ELEMENT?: never; }>(buffer: TArrayBuffer, byteOffset?: number, byteLength?: number): DataView<TArrayBuffer>;`,
            replacement: `new <TArrayBuffer extends ArrayBufferLike & { BYTES_PER_ELEMENT?: never; }, ByteLength extends number = number>(buffer: TArrayBuffer, byteOffset?: number, byteLength?: ByteLength): DataView<TArrayBuffer, ByteLength>;`,
          },
        ],
      },
    ],
  },
  {
    filePath: "node_modules/typescript/lib/lib.es2015.symbol.wellknown.d.ts",
    replacementGroups: [
      {
        sectionPattern: /^[\w\W]+$/,
        replacements: [
          {
            pattern: `interface DataView<TArrayBuffer extends ArrayBufferLike> {`,
            replacement: `interface DataView<TArrayBuffer extends ArrayBufferLike, ByteLength extends number = number> {`,
          },
        ],
      },
    ],
  },
  {
    filePath: "node_modules/typescript/lib/lib.es2020.bigint.d.ts",
    replacementGroups: [
      {
        sectionPattern: /^[\w\W]+$/,
        replacements: [
          {
            pattern: `interface DataView<TArrayBuffer extends ArrayBufferLike> {`,
            replacement: `interface DataView<TArrayBuffer extends ArrayBufferLike, ByteLength extends number = number> {`,
          },
        ],
      },
    ],
  },
  {
    filePath: "node_modules/typescript/lib/lib.esnext.float16.d.ts",
    replacementGroups: [
      {
        sectionPattern: /^[\w\W]+$/,
        replacements: [
          {
            pattern: `interface DataView<TArrayBuffer extends ArrayBufferLike> {`,
            replacement: `interface DataView<TArrayBuffer extends ArrayBufferLike, ByteLength extends number = number> {`,
          },
        ],
      },
    ],
  },
];

const directory = Bun.argv[2] ?? ".";

for (const fileReplacement of replacements) {
  try {
    await applyFileReplacement(directory, fileReplacement);
  } catch (error) {
    throw new Error(
      `Error applying file replacement: ${fileReplacement.filePath}`,
      { cause: error }
    );
  }
}

type FileReplacement = {
  /** Path of the file to modify. */
  filePath: string;
  /** List of replacement groups to apply to the file. */
  replacementGroups: ReplacementGroup[];
};

type ReplacementGroup = {
  /** Pattern matching the section to search for replacements in. */
  sectionPattern: RegExp;
  /** List of replacements to apply to the matched section. */
  replacements: Replacement[];
};

type Replacement = {
  /** Pattern matching the string to replace. */
  pattern: RegExp | string;
  /** String to replace the matched pattern with. */
  replacement: string;
};

async function applyFileReplacement(
  directory: string,
  fileReplacement: FileReplacement
) {
  const path = `${directory}/${fileReplacement.filePath}`;
  const file = Bun.file(path);

  let content = await file.text();

  for (const groupReplacement of fileReplacement.replacementGroups) {
    content = applyReplacementGroup(content, groupReplacement);
  }

  await file.write(content);
}

function applyReplacementGroup(
  string: string,
  groupReplacement: ReplacementGroup
) {
  if (!string.match(groupReplacement.sectionPattern)) {
    throw new Error(
      `Section pattern not found: ${groupReplacement.sectionPattern}`
    );
  }

  const start = string.search(groupReplacement.sectionPattern);
  const end = start + string.match(groupReplacement.sectionPattern)![0].length;

  const before = string.slice(0, start);
  const after = string.slice(end);

  let modified = string.slice(start, end);
  for (const replacement of groupReplacement.replacements) {
    try {
      modified = applyReplacement(modified, replacement);
    } catch (error) {
      throw new Error(
        `Error applying replacement group.\nPattern: ${groupReplacement.sectionPattern}`,
        { cause: error }
      );
    }
  }

  return before + modified + after;
}

function applyReplacement(string: string, replacement: Replacement) {
  if (replacement.pattern instanceof RegExp) {
    const res = string.match(replacement.pattern);
    if (!res) {
      throw new Error(
        `Replacement pattern not found.\nPattern: ${replacement.pattern}\nReplacement: ${replacement.replacement}`
      );
    }
  } else {
    if (!string.includes(replacement.pattern)) {
      throw new Error(
        `Replacement pattern not found.\nPattern: ${replacement.pattern}\nReplacement: ${replacement.replacement}`
      );
    }
  }

  return string.replace(replacement.pattern, replacement.replacement);
}
