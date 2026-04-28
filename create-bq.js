import { BigQuery } from '@google-cloud/bigquery';
import dotenv from 'dotenv';

dotenv.config();

async function createDatasetAndTable() {
  try {
    const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    const bqConfig = { 
      credentials, 
      projectId: credentials.project_id 
    };
    
    const bigquery = new BigQuery(bqConfig);
    const datasetId = 'bias_audit_dataset';
    const tableId = 'loan_applications';
    
    console.log('Getting or creating dataset:', datasetId);
    let dataset;
    try {
      [dataset] = await bigquery.createDataset(datasetId);
      console.log('Dataset created:', dataset.id);
    } catch (e) {
      if (e.message.includes('Already Exists')) {
        dataset = bigquery.dataset(datasetId);
        console.log('Dataset already exists, using it:', datasetId);
      } else {
        throw e;
      }
    }
    
    console.log('\nGetting or creating table:', tableId);
    let table;
    const schema = [
      { name: 'application_id', type: 'INTEGER', mode: 'REQUIRED' },
      { name: 'age', type: 'INTEGER' },
      { name: 'gender', type: 'STRING' },
      { name: 'income', type: 'FLOAT' },
      { name: 'credit_score', type: 'INTEGER' },
      { name: 'loan_amount', type: 'FLOAT' },
      { name: 'approved', type: 'INTEGER' }, // 1 = approved, 0 = rejected
      { name: 'application_date', type: 'TIMESTAMP' },
    ];
    
    try {
      [table] = await dataset.createTable(tableId, { schema });
      console.log('Table created:', table.id);
    } catch (e) {
      if (e.message.includes('Already Exists')) {
        table = dataset.table(tableId);
        console.log('Table already exists, using it:', tableId);
      } else {
        throw e;
      }
    }
    
    console.log('\nInserting sample data using load job...');
    const query = `
      INSERT INTO \`${credentials.project_id}.${datasetId}.${tableId}\`
      (application_id, age, gender, income, credit_score, loan_amount, approved, application_date)
      VALUES
      (1, 35, 'male', 75000, 720, 250000, 1, CURRENT_TIMESTAMP()),
      (2, 28, 'female', 65000, 680, 200000, 1, CURRENT_TIMESTAMP()),
      (3, 42, 'male', 55000, 650, 180000, 0, CURRENT_TIMESTAMP()),
      (4, 31, 'female', 85000, 750, 300000, 1, CURRENT_TIMESTAMP()),
      (5, 45, 'male', 45000, 600, 150000, 0, CURRENT_TIMESTAMP()),
      (6, 29, 'female', 70000, 710, 220000, 1, CURRENT_TIMESTAMP()),
      (7, 38, 'male', 60000, 670, 190000, 0, CURRENT_TIMESTAMP()),
      (8, 33, 'female', 90000, 780, 350000, 1, CURRENT_TIMESTAMP())
    `;
    
    const [job] = await bigquery.createQueryJob({ query });
    await job.getQueryResults();
    console.log('Sample data inserted successfully!');
    
    console.log('\n=== Configuration for .env ===');
    console.log(`BIGQUERY_DATASET_ID=${datasetId}`);
    console.log(`BIGQUERY_TABLE_ID=${tableId}`);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

createDatasetAndTable();
