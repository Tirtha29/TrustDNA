import env from '../config/env.js';
import csvReaderService from '../services/csvReader.service.js';
import datasetRegistry from '../services/datasetRegistry.service.js';
import refreshStatusService from '../services/refreshStatus.service.js';

export function healthCheck(req, res) {
  const health = refreshStatusService.getHealth();
  
  res.status(200).json({
    ...health,
    environment: env.NODE_ENV,
  });
}
