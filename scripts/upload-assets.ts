
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadFile(bucketName: string, filePath: string, fileName: string) {
  const fileBuffer = fs.readFileSync(filePath);
  
  // Try to create bucket if it doesn't exist
  const { data: bucketData, error: bucketError } = await supabase.storage.getBucket(bucketName);
  if (bucketError) {
    console.log(`Bucket ${bucketName} not found, attempting to create...`);
    await supabase.storage.createBucket(bucketName, { public: true });
  }

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(fileName, fileBuffer, {
      upsert: true,
      contentType: 'image/png'
    });

  if (error) {
    console.error(`Error uploading ${fileName}:`, error.message);
    return null;
  }

  const { data: { publicUrl } } = supabase.storage
    .from(bucketName)
    .getPublicUrl(fileName);

  console.log(`Successfully uploaded ${fileName}: ${publicUrl}`);
  return publicUrl;
}

async function main() {
  const assets = [
    { path: 'src/assets/fundvora.png', name: 'fundvora.png' },
    { path: 'src/assets/dashboard_preview.png', name: 'dashboard_preview.png' }
  ];

  for (const asset of assets) {
    if (fs.existsSync(asset.path)) {
      await uploadFile('public-assets', asset.path, asset.name);
    } else {
      console.warn(`File not found: ${asset.path}`);
    }
  }
}

main();
