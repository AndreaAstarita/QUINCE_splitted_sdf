/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(["N/record", "N/log", "N/search"], function (record, log, search) {
  function beforeSubmit(context) {
    log.debug("context.type", context.type);

    if (
      context.newRecord.type !== "itemreceipt" ||
      context.type !== context.UserEventType.CREATE
    ) {
      return;
    }

    var newRecord = context.newRecord;
    var tranDate = newRecord.getValue({ fieldId: "trandate" });
    var lineCount = newRecord.getLineCount({ sublistId: "item" });

    log.debug("Item Receipt tranDate", tranDate);

    for (var i = 0; i < lineCount; i++) {
      var item = newRecord.getSublistValue({
        sublistId: "item",
        fieldId: "item",
        line: i,
      });

      // Verifica il tipo di item direttamente dalla linea dell'item receipt
      var itemType = newRecord.getSublistValue({
        sublistId: "item",
        fieldId: "itemtype",
        line: i,
      });

      log.debug("Item " + item + " - Type", itemType);

      if (itemType !== "InvtPart") {
        log.debug("Item " + item + " - Skipping: not an inventory item");
        continue;
      }

      var itemRecord = record.load({
        type: record.Type.INVENTORY_ITEM,
        id: item,
      });

      var expirationDays = itemRecord.getValue({
        fieldId: "custitem_xxns_day_expiration_date",
      });

      if (expirationDays) {
        var expirationDate = new Date(tranDate);
        expirationDate.setDate(
          expirationDate.getDate() + parseInt(expirationDays)
        );

        log.debug("Item " + item + " - Expiration days", expirationDays);
        log.debug(
          "Item " + item + " - Calculated expiration date",
          expirationDate
        );

        var inventoryDetail = newRecord.getSublistSubrecord({
          sublistId: "item",
          fieldId: "inventorydetail",
          line: i,
        });

        log.debug("inventoryDetail", inventoryDetail)

        if (inventoryDetail) {
          var detailLineCount = inventoryDetail.getLineCount({
            sublistId: "inventoryassignment",
          });

          for (var j = 0; j < detailLineCount; j++) {
            var lotNumber = inventoryDetail.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "receiptinventorynumber",
              line: j,
            });

            log.debug("lotNumber", lotNumber)
            log.debug("item", item)

            if (lotNumber) {
              var inventorynumberSearchObj = search.create({
                type: "inventorynumber",
                filters: [
                  ["inventorynumber", "is", lotNumber],
                  "AND",
                  ["item", "anyof", item],
                  "AND",
                  ["expirationdate", "isnotempty", ""]
                ],
                columns: ["internalid"]
              });

              var searchResultCount = inventorynumberSearchObj.runPaged().count;
              log.debug("searchResultCount", searchResultCount)

              if (searchResultCount === 0) {
                inventoryDetail.setSublistValue({
                  sublistId: "inventoryassignment",
                  fieldId: "expirationdate",
                  line: j,
                  value: expirationDate,
                });

                log.debug("Data di scadenza impostata per il lotto", lotNumber);
              } else {
                log.debug("Lotto già presente con scadenza valorizzata", lotNumber);
              }
            }
          }
        }
      }
    }
  }

  return {
    beforeSubmit: beforeSubmit,
  };
});