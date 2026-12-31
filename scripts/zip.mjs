// Writes a .zip archive without any dependency: enough of the format for a flat list of text files.
// The same files always give the same bytes (entries carry a fixed date), so the archive's hash
// changes only when a translation does.

import zlib from 'node:zlib';

// files: [{ name, data }] with data a string or Buffer. Returns the archive as a Buffer.
export function zip(files) {
    const parts = [];
    const directory = [];
    let offset = 0;

    for (const file of files) {
        const name = Buffer.from(file.name, 'utf8');
        const data = Buffer.from(file.data);
        const compressed = zlib.deflateRawSync(data, { level: 9 });

        // Fields shared by the entry's own header and its line in the central directory.
        const common = Buffer.alloc(26);
        common.writeUInt16LE(20, 0);                 // version needed: 2.0
        common.writeUInt16LE(0x0800, 2);             // flags: name is UTF-8
        common.writeUInt16LE(8, 4);                  // method: deflate
        common.writeUInt16LE(0, 6);                  // time 00:00:00
        common.writeUInt16LE(0x0021, 8);             // date 1980-01-01
        common.writeUInt32LE(zlib.crc32(data), 10);
        common.writeUInt32LE(compressed.length, 14);
        common.writeUInt32LE(data.length, 18);
        common.writeUInt16LE(name.length, 22);
        common.writeUInt16LE(0, 24);                 // no extra field

        const local = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), common, name, compressed]);

        const tail = Buffer.alloc(14);               // no comment, disk 0, attributes 0
        tail.writeUInt32LE(offset, 10);              // where the entry starts
        directory.push(Buffer.concat([Buffer.from([0x50, 0x4b, 0x01, 0x02, 20, 0]), common, tail, name]));

        parts.push(local);
        offset += local.length;
    }

    const central = Buffer.concat(directory);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(files.length, 8);
    end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(central.length, 12);
    end.writeUInt32LE(offset, 16);

    return Buffer.concat([...parts, central, end]);
}
