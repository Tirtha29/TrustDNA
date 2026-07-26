import csvReaderService from '../services/csvReader.service.js';
import refreshStatusService from '../services/refreshStatus.service.js';

export async function refresh(req, res, next) {
  try {
    const { dataset, folder } = req.body || {};

    if (dataset) {
      const result = await csvReaderService.refreshDataset(dataset, { folder });

      if (!result) {
        res.status(404).json({
          success: false,
          message: `Dataset "${dataset}" not found`,
        });
        return;
      }

      // Record the refresh event
      refreshStatusService.recordDatasetRefresh(result);

      res.status(200).json({
        success: true,
        message: `Dataset "${dataset}" refreshed`,
        data: result,
        refreshedAt: refreshStatusService.lastRefreshTime,
      });
      return;
    }

    const results = await csvReaderService.refreshAll();
    
    // Record the refresh event
    refreshStatusService.recordRefresh(results);

    res.status(200).json({
      success: true,
      message: `Refreshed ${results.length} cached dataset(s)`,
      data: results,
      refreshedAt: refreshStatusService.lastRefreshTime,
    });
  } catch (err) {
    next(err);
  }
}
