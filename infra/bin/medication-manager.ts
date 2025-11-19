#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { MedicationManagerStack } from '../lib/medication-manager-stack';

const app = new cdk.App();
new MedicationManagerStack(app, 'MedicationManagerStack', { env: { region: process.env.CDK_REGION || 'us-east-1' } });
