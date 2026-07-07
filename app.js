import { DuckDBInstance } from '@duckdb/node-api';
import { MongoClient } from 'mongodb';
import parquet from 'parquetjs-lite';
const { ParquetSchema, ParquetWriter } = parquet;

async function insert_data() {
    // Option B: Create/open a persistent database file
    const instance = await DuckDBInstance.create('./data/shimmydb.db');

    // Establish the connection
    const connection = await instance.connect();

    /* Insert individual rows using parameterized statements*/
    const stmt = await connection.prepare('INSERT INTO users VALUES (?, ?, ?)');

    stmt.bind([1, 'Alice', true]);
    await stmt.run();

    stmt.bind([2, 'Bob', false]);
    await stmt.run();

    /* Read back to verify */
    const reader = await connection.runAndReadAll('SELECT * FROM users');
    console.log(reader.getRows());


    connection.disconnectSync();
}

async function query_data() {
    const instance = await DuckDBInstance.create('./data/shimmydb.db');
    const connection = await instance.connect();
    const reader = await connection.runAndReadAll('SELECT * FROM users');
    console.log(reader.getRows());
    connection.disconnectSync();
}

async function export_data() {
    console.log('Exporting data to parquet file');
    const schema = new ParquetSchema({
        _id: { type: 'UTF8' },
        sku: { type: 'UTF8' },
        price: { type: 'DOUBLE' },
        quantity: { type: 'INT64' },
        updatedAt: { type: 'TIMESTAMP_MILLIS' },
    });
    
    async function exportCollection() {
        console.log('Connecting to MongoDB');
        const client = await MongoClient.connect(process.env.MONGODB_URI);
        const products = client.db('products').collection('products');

        const writer = await ParquetWriter.openFile(schema, './data/landing/products.parquet');
        const cursor = products.find({});

        for await (const doc of cursor) {
            await writer.appendRow({
                _id: doc._id.toString(),
                sku: doc.sku,
                price: doc.price,
                quantity: doc.quantity,
                updatedAt: doc.updatedAt,
            });
        }
        await writer.close();
        await client.close();
    }
    await exportCollection();
}
async function main() {
    //await insert_data();
    await query_data();
    //await export_data();
}
main();