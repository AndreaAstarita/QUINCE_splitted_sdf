/**
 * Script per copiare il numero di lotto dal Work Order al Purchase Order
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record', 'N/search', 'N/log'], function (record, search, log) {

    /**
     * Function che viene eseguita dopo il salvataggio di un Purchase Order
     * @param {Object} context - Contesto di esecuzione dello script
     */
    function afterSubmit(context) {
        try {
            // Verifica che sia un evento di creazione o modifica
            if (context.type !== context.UserEventType.CREATE && context.type !== context.UserEventType.EDIT) {
                return;
            }

            // Carica il record del Purchase Order
            var poRecord = context.newRecord;
            var poId = poRecord.id;
            var purchaseOrder = record.load({
                type: record.Type.PURCHASE_ORDER,
                id: poId,
                isDynamic: true
            });

            // Ottiene il numero di linee del Purchase Order
            var lineCount = purchaseOrder.getLineCount({
                sublistId: 'item'
            });

            // Variabile per tenere traccia se sono state fatte modifiche
            var hasChanges = false;

            // Ciclo su tutte le linee del Purchase Order
            for (var i = 0; i < lineCount; i++) {
                // Ottiene il campo 'createdoutsourcedwokey' per la linea corrente
                var woId = purchaseOrder.getSublistValue({
                    sublistId: 'item',
                    fieldId: 'createdoutsourcedwokey',
                    line: i
                });

                // Verifica se esiste un Work Order collegato
                if (woId) {
                    // Carica il Work Order
                    var workOrder = record.load({
                        type: record.Type.WORK_ORDER,
                        id: woId
                    });

                    // Ottiene il numero di lotto dal Work Order
                    var lotNumber = workOrder.getValue({
                        fieldId: 'custbody_xxns_numerodilotto'
                    });

                    // Se il numero di lotto esiste, lo imposta nella linea del Purchase Order
                    if (lotNumber) {
                        purchaseOrder.selectLine({
                            sublistId: 'item',
                            line: i
                        });

                        purchaseOrder.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_xxns_lotnumberline',
                            value: lotNumber
                        });

                        purchaseOrder.commitLine({
                            sublistId: 'item'
                        });

                        hasChanges = true;

                        log.debug({
                            title: 'Numero di lotto copiato',
                            details: 'WO ID: ' + woId + ', Numero di lotto: ' + lotNumber + ', Linea PO: ' + i
                        });
                    }
                }
            }

            // Salva il Purchase Order solo se sono state fatte modifiche
            if (hasChanges) {
                purchaseOrder.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });

                log.audit({
                    title: 'Purchase Order aggiornato',
                    details: 'ID PO: ' + poId + ' - Aggiornamento dei numeri di lotto completato'
                });
            }

        } catch (e) {
            log.error({
                title: 'Errore durante l\'aggiornamento del Purchase Order',
                details: 'ID PO: ' + poId + ' - Errore: ' + e.message
            });
        }
    }

    return {
        afterSubmit: afterSubmit
    };
});