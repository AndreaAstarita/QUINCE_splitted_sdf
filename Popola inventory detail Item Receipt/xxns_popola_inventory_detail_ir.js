/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/record', 'N/log'], function (record, log) {
    function afterSubmit(context) {
        if (context.type !== context.UserEventType.CREATE) {
            return;
        }

        try {
            var itemReceipt = context.newRecord;
            var workOrderId = itemReceipt.getValue('custbodyxxns_linktworkorderjoin');

            if (workOrderId) {
                // Carica il Work Order
                var workOrder = record.load({
                    type: record.Type.WORK_ORDER,
                    id: workOrderId
                });

                // Ottieni il subrecord Inventory Detail dall'Item Receipt
                var inventoryDetailReceipt = itemReceipt.getSubrecord({
                    fieldId: 'inventorydetail'
                });

                // Ottieni il subrecord Inventory Detail del Work Order
                var inventoryDetailWorkOrder = workOrder.getSubrecord({
                    fieldId: 'inventorydetail'
                });

                // Loop attraverso le righe dell'Inventory Detail dell'Item Receipt
                var assignmentCount = inventoryDetailReceipt.getLineCount({ sublistId: 'inventoryassignment' });
                for (var i = 0; i < assignmentCount; i++) {
                    var Lotid = inventoryDetailReceipt.getSublistValue({
                        sublistId: 'inventoryassignment',
                        fieldId: 'issueinventorynumber',
                        line: i
                    });
                    var quantity = inventoryDetailReceipt.getSublistValue({
                        sublistId: 'inventoryassignment',
                        fieldId: 'quantity',
                        line: i
                    });

                    // Aggiungi ogni linea all'Inventory Detail del Work Order
                    inventoryDetailWorkOrder.selectNewLine({ sublistId: 'inventoryassignment' });
                    inventoryDetailWorkOrder.setCurrentSublistValue({
                        sublistId: 'inventoryassignment',
                        fieldId: 'issueinventorynumber',
                        value: Lotid
                    });
                    inventoryDetailWorkOrder.setCurrentSublistValue({
                        sublistId: 'inventoryassignment',
                        fieldId: 'quantity',
                        value: quantity
                    });
                    inventoryDetailWorkOrder.commitLine({ sublistId: 'inventoryassignment' });
                }

                // Salva il Work Order con i dettagli aggiornati
                workOrder.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });
                log.debug('Success', 'Inventory details updated for Work Order ID: ' + workOrderId);
            } else {
                log.error('Error', 'Work Order ID is missing.');
            }
        } catch (e) {
            log.error('Error in afterSubmit', e.message);
        }
    }

    return {
        afterSubmit: afterSubmit
    };
});
