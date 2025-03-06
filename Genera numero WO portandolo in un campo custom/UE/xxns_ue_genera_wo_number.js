/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 * @description Script per copiare il numero del WO in un campo personalizzato al salvataggio se custitem1 è true, altrimenti svuota il campo
 */
define(['N/record', 'N/log', 'N/search'], function(record, log, search) {
    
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
                    
                    // Ottieni l'ID dell'articolo assembly
                    var assemblyItemId = currentRecord.getValue({
                        fieldId: 'assemblyitem'
                    });
                    
                    if (!assemblyItemId) {
                        log.debug({
                            title: 'Nessun articolo assembly',
                            details: 'Work Order senza articolo assembly'
                        });
                        
                        // Se non c'è un articolo assembly, svuota il campo personalizzato
                        currentRecord.setValue({
                            fieldId: 'custbody_xxns_numerodilotto',
                            value: ''
                        });
                        
                        return;
                    }
                    
                    // Cerca l'articolo per verificare il valore di custitem1
                    var itemSearch = search.create({
                        type: search.Type.ITEM,
                        filters: [
                            ['internalid', 'anyof', assemblyItemId]
                        ],
                        columns: ['custitem1']
                    });
                    
                    var searchResult = itemSearch.run().getRange({ start: 0, end: 1 });
                    
                    if (searchResult && searchResult.length > 0) {
                        var custitem1Value = searchResult[0].getValue('custitem1');
                        
                        // Se custitem1 è true (in NetSuite è rappresentato come 'T')
                        if (custitem1Value === true) {
                            // Ottieni il numero del WO
                            var woNumber = currentRecord.getValue({
                                fieldId: 'tranid'  // Campo standard per il numero di transazione
                            });
                            
                            log.debug({
                                title: 'Numero WO trovato (custitem1 è true)',
                                details: 'WO: ' + woNumber + ', Assembly Item: ' + assemblyItemId
                            });
                            
                            // Imposta il valore nel campo personalizzato
                            currentRecord.setValue({
                                fieldId: 'custbody_xxns_numerodilotto',
                                value: woNumber
                            });
                            
                            log.debug({
                                title: 'Campo personalizzato aggiornato',
                                details: 'Valore copiato: ' + woNumber
                            });
                        } else {
                            // Se custitem1 NON è true, svuota il campo personalizzato
                            currentRecord.setValue({
                                fieldId: 'custbody_xxns_numerodilotto',
                                value: ''
                            });
                            
                            log.debug({
                                title: 'Campo personalizzato svuotato',
                                details: 'Custitem1 non è true per l\'articolo assembly ' + assemblyItemId
                            });
                        }
                    } else {
                        // Se l'articolo non viene trovato, svuota comunque il campo personalizzato
                        currentRecord.setValue({
                            fieldId: 'custbody_xxns_numerodilotto',
                            value: ''
                        });
                        
                        log.debug({
                            title: 'Articolo non trovato',
                            details: 'L\'articolo assembly con ID ' + assemblyItemId + ' non è stato trovato'
                        });
                    }
                }
            }
        } catch (e) {
            log.error({
                title: 'Errore durante la gestione del numero WO',
                details: e.toString()
            });
        }
    }
    
    return {
        beforeSubmit: beforeSubmit
    };
});