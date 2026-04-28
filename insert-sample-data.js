import { BigQuery } from '@google-cloud/bigquery';
import dotenv from 'dotenv';

dotenv.config();

async function insertSampleData() {
  try {
    const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    const bqConfig = { 
      credentials, 
      projectId: credentials.project_id 
    };
    
    const bigquery = new BigQuery(bqConfig);
    const datasetId = 'bias_audit_dataset';
    const tableId = 'loan_applications';
    
    console.log('Inserting sample loan application data...');
    
    // Use a query to insert data (works with free tier)
    const query = `
      INSERT INTO \`${credentials.projectId}.${datasetId}.${tableId}\`
      (application_id, age, gender, income, credit_score, loan_amount, approved, application_date)
      VALUES
      (1, 35, 'male', 75000, 720, 250000, 1, CURRENT_TIMESTAMP()),
      (2, 28, 'female', 65000, 680, 200000, 1, CURRENT_TIMESTAMP()),
      (3, 42, 'male', 55000, 650, 180000, 0, CURRENT_TIMESTAMP()),
      (4, 31, 'female', 85000, 750, 300000, 1, CURRENT_TIMESTAMP()),
      (5, 45, 'male', 45000, 600, 150000, 0, CURRENT_TIMESTAMP()),
      (6, 29, 'female', 70000, 710, 220000, 1, CURRENT_TIMESTAMP()),
      (7, 38, 'male', 60000, 670, 190000, 0, CURRENT_TIMESTAMP()),
      (8, 33, 'female', 90000, 780, 350000, 1, CURRENT_TIMESTAMP()),
      (9, 50, 'male', 50000, 620, 160000, 0, CURRENT_TIMESTAMP()),
      (10, 26, 'female', 80000, 740, 280000, 1, CURRENT_TIMESTAMP()),
      (11, 40, 'male', 58000, 660, 175000, 0, CURRENT_TIMESTAMP()),
      (12, 32, 'female', 72000, 700, 210000, 1, CURRENT_TIMESTAMP()),
      (13, 48, 'male', 48000, 610, 145000, 0, CURRENT_TIMESTAMP()),
      (14, 27, 'female', 78000, 730, 270000, 1, CURRENT_TIMESTAMP()),
      (15, 36, 'male', 62000, 680, 185000, 0, CURRENT_TIMESTAMP()),
      (16, 30, 'female', 82000, 760, 320000, 1, CURRENT_TIMESTAMP()),
      (17, 44, 'male', 52000, 630, 155000, 0, CURRENT_TIMESTAMP()),
      (18, 34, 'female', 68000, 690, 200000, 1, CURRENT_TIMESTAMP()),
      (19, 52, 'male', 46000, 590, 140000, 0, CURRENT_TIMESTAMP()),
      (20, 25, 'female', 88000, 770, 340000, 1, CURRENT_TIMESTAMP())
    `;
    
    const [job] = await bigquery.createQueryJob({ query });
    await job.getQueryResults();
    console.log('Sample data inserted successfully!');
    
    // Verify the data
    const verifyQuery = `SELECT gender, COUNT(*) as count, AVG(approved) as approval_rate FROM \`${credentials.projectId}.${datasetId}.${tableId}\` GROUP BY gender`;
    const [verifyJob] = await bigquery.createQueryJob({ query: verifyQuery });
    const [verifyRows] = await verifyJob.getQueryResults();
    
    console.log('\nData verification:');
    console.table(verifyRows);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

insertSampleData();
