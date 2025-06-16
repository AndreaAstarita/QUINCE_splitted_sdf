/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(["N/record", "N/log"], function (record, log) {
  function beforeSubmit(context) {
    log.debug("context.type", context.type);
    // Verifica che il record sia un Item Receipt e che sia in fase di creazione
    if (
      context.newRecord.type !== "itemreceipt" ||
      context.type !== context.UserEventType.CREATE
      //   context.type !== context.UserEventType.EDIT
    ) {
      return; // Esci dalla funzione se non è un Item Receipt o non è in fase di creazione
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

      // Carica il record dell'articolo per ottenere i giorni di scadenza
      var itemRecord = record.load({
        type: record.Type.INVENTORY_ITEM,
        id: item,
      });

      var expirationDays = itemRecord.getValue({
        fieldId: "custitem_xxns_day_expiration_date",
      });

      if (expirationDays) {
        // Calcola la data di scadenza
        var expirationDate = new Date(tranDate);
        expirationDate.setDate(
          expirationDate.getDate() + parseInt(expirationDays)
        );

        log.debug("Item " + item + " - Expiration days", expirationDays);
        log.debug(
          "Item " + item + " - Calculated expiration date",
          expirationDate
        );

        // Accede all'inventory detail della linea
        var inventoryDetail = newRecord.getSublistSubrecord({
          sublistId: "item",
          fieldId: "inventorydetail",
          line: i,
        });

        if (inventoryDetail) {
          var detailLineCount = inventoryDetail.getLineCount({
            sublistId: "inventoryassignment",
          });

          // Imposta la data di scadenza per ogni linea dell'inventory detail
          for (var j = 0; j < detailLineCount; j++) {
            inventoryDetail.setSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "expirationdate",
              line: j,
              value: expirationDate,
            });
          }
        }
      }
    }
  }

  return {
    beforeSubmit: beforeSubmit,
  };
});
