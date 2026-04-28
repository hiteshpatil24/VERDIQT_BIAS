import { BigQuery } from '@google-cloud/bigquery';
import dotenv from 'dotenv';

dotenv.config();

async function checkBigQuery() {
  try {
    const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    const bqConfig = { 
      credentials, 
      projectId: credentials.project_id 
    };
    
    const bigquery = new BigQuery(bqConfig);
    
    console.log('Connected to BigQuery project:', credentials.project_id);
    console.log('\nListing datasets...');
    
    const [datasets] = await bigquery.getDatasets();
    
    if (datasets.length === 0) {
      console.log('No datasets found in this project.');
      console.log('\nTo create a dataset, run:');
      console.log('bq mk your_dataset_name');
    } else {
      console.log(`Found ${datasets.length} dataset(s):`);
      for (const dataset of datasets) {
        console.log(`  - ${dataset.id}`);
        
        // List tables in each dataset
        const [tables] = await dataset.getTables();
        if (tables.length > 0) {
          console.log(`    Tables: ${tables.map(t => t.id).join(', ')}`);
        }
      }
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkBigQuery();
