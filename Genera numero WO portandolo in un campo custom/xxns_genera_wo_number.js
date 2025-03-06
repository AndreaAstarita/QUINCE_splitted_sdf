/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 * @description Script per copiare il numero del WO in un campo personalizzato al salvataggio
 */
define(['N/record', 'N/log'], function(record, log) {
    
    /**
     * Funzione che viene eseguita prima del salvataggio del record
     * @param {Object} context - Contesto dello script
     * @param {Record} context.newRecord - Nuovo record da salvare
     */
    function beforeSubmit(context) {
        try {
            // Controlla se è un'operazione di creazione o modifica
            if (context.type === context.UserEventType.CREATE || 
                context.type === context.UserEventType.EDIT) {
                
                var currentRecord = context.newRecord;
                
                // Ottieni il tipo di record per verificare che sia un Work Order
                var recordType = currentRecord.type;
                
                if (recordType === record.Type.WORK_ORDER) {
                    // Ottieni il numero del WO
                    var woNumber = currentRecord.getValue({
                        fieldId: 'tranid'  // Campo standard per il numero di transazione
                    });
                    
                    log.debug({
                        title: 'Numero WO trovato',
                        details: woNumber
                    });
                    
                    // Imposta il valore nel campo personalizzato
                    // Sostituisci 'custbody_wo_number_copy' con l'ID del tuo campo personalizzato
                    currentRecord.setValue({
                        fieldId: 'custbody_wo_number_copy',
                        value: woNumber
                    });
                    
                    log.debug({
                        title: 'Campo personalizzato aggiornato',
                        details: 'Valore copiato: ' + woNumber
                    });
                }
            }
        } catch (e) {
            log.error({
                title: 'Errore durante la copia del numero WO',
                details: e.toString()
            });
        }
    }
    
    return {
        beforeSubmit: beforeSubmit
    };
});