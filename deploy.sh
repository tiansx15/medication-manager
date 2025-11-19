#!/bin/bash
cd backend
npm run predeploy
cd ../infra
npm run deploy
