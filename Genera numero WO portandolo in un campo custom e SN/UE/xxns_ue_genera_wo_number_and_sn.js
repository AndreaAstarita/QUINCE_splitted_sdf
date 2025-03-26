/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 * @description Script per copiare il numero del WO in un campo personalizzato al salvataggio 
 * e per creare record di numeri seriali in base alla quantità del work order (solo in creazione)
 */
define(['N/record', 'N/log', 'N/search'], function (record, log, search) {

    /**
     * Funzione per ottenere il prossimo numero seriale per una data sequenza
     * @param {String} sequenza - Valore della sequenza (categoria)
     * @returns {Number} - Il prossimo numero seriale da utilizzare
     */
    function getNextSerialNumber(sequenza) {
        try {
            // Cerca tutti i numeri seriali per la sequenza specificata
            var serialNumberSearch = search.create({
                type: 'customrecordxxns_serial_number_interface',
                filters: [
                    ['custrecord_xxns_sn_sequenza', 'is', sequenza]
                ],
                columns: [
                    search.createColumn({
                        name: 'custrecord_xxns_sn_numero_seriale'
                    })
                ]
            });

            var searchResults = serialNumberSearch.run().getRange({ start: 0, end: 1000 });

            // Trova il massimo numero seriale per la sequenza, indipendentemente dall'anno
            var maxSerialNumberPart = 0;
            if (searchResults && searchResults.length > 0) {
                for (var i = 0; i < searchResults.length; i++) {
                    var serialNumber = searchResults[i].getValue('custrecord_xxns_sn_numero_seriale');
                    var numericPart;

                    // Estrai diversamente in base alla sequenza
                    if (sequenza == 1) {
                        // Per sequenza 1, il formato è "XXX-YYYY"
                        var parts = serialNumber.split('-');
                        if (parts.length > 0) {
                            numericPart = parseInt(parts[0], 10);
                        }
                    } else {
                        // Per altre sequenze, il formato è "CXXX-YYYY"
                        var parts = serialNumber.split('-');
                        if (parts.length > 0) {
                            // Togli il primo carattere (categoria) e prendi solo il numero
                            numericPart = parseInt(parts[0].substring(1), 10);
                        }
                    }

                    if (!isNaN(numericPart) && numericPart > maxSerialNumberPart) {
                        maxSerialNumberPart = numericPart;
                    }
                }
                return maxSerialNumberPart + 1;
            } else {
                // Nessun record trovato, determina il numero iniziale in base alla sequenza
                if (sequenza == 1) {
                    return 181; // Per la sequenza 1, inizia da 181
                } else {
                    return 1; // Per tutte le altre sequenze, inizia da 1
                }
            }
        } catch (e) {
            log.error({
                title: 'Errore nel calcolo del prossimo numero seriale',
                details: e.toString()
            });
            return 1; // In caso di errore, ritorna 1 di default
        }
    }

    /**
     * Funzione beforeSubmit (vuota perché tutta la logica è stata spostata in afterSubmit)
     * @param {Object} context - Contesto dello script
     */
    function beforeSubmit(context) {
        // Tutta la logica è stata spostata in afterSubmit
    }

    /**
     * Funzione che viene eseguita dopo il salvataggio del record
     * @param {Object} context - Contesto dello script
     */
    function afterSubmit(context) {
        try {
            // Controlla se è un'operazione di creazione o modifica
            if (context.type === context.UserEventType.CREATE ||
                context.type === context.UserEventType.EDIT) {

                var currentRecord = context.newRecord;
                var recordType = currentRecord.type;

                if (recordType === record.Type.WORK_ORDER) {
                    // Carica il record completo per avere accesso a tutti i campi
                    var workOrder = record.load({
                        type: record.Type.WORK_ORDER,
                        id: currentRecord.id,
                        isDynamic: false
                    });

                    // Ottieni l'ID dell'articolo assembly
                    var assemblyItemId = workOrder.getValue({
                        fieldId: 'assemblyitem'
                    });

                    if (!assemblyItemId) {
                        log.debug({
                            title: 'Nessun articolo assembly',
                            details: 'Work Order senza articolo assembly'
                        });

                        // Se non c'è un articolo assembly, svuota il campo personalizzato
                        workOrder.setValue({
                            fieldId: 'custbody_xxns_numerodilotto',
                            value: ''
                        });

                        workOrder.save();
                        return;
                    }

                    // Cerca l'articolo per verificare il valore di custitem_xxns_autogeneratednumber
                    var itemSearch = search.create({
                        type: search.Type.ITEM,
                        filters: [
                            ['internalid', 'anyof', assemblyItemId]
                        ],
                        columns: ['custitem_xxns_autogeneratednumber', 'custitemxxns_machinetype']
                    });

                    var searchResult = itemSearch.run().getRange({ start: 0, end: 1 });

                    if (searchResult && searchResult.length > 0) {
                        var autoGeneratedNumberValue = searchResult[0].getValue('custitem_xxns_autogeneratednumber');
                        var sequenzaValue = searchResult[0].getValue('custitemxxns_machinetype');
                        var sequenzaText = searchResult[0].getText('custitemxxns_machinetype');

                        // Gestisci il caso custitem_xxns_autogeneratednumber = 2
                        if (autoGeneratedNumberValue === '2') {
                            // Ottieni il numero del WO
                            var woNumber = workOrder.getValue({
                                fieldId: 'tranid'  // Campo standard per il numero di transazione
                            });

                            // Ottieni le ultime due cifre dell'anno corrente
                            var currentYear = new Date().getFullYear().toString().slice(-2);

                            // Aggiungi le ultime due cifre dell'anno corrente al numero del WO
                            var updatedWoNumber = currentYear + woNumber;

                            log.debug({
                                title: 'Numero WO trovato (autoGeneratedNumber è 2)',
                                details: 'WO: ' + woNumber + ', Assembly Item: ' + assemblyItemId
                            });

                            // Imposta il valore nel campo personalizzato
                            workOrder.setValue({
                                fieldId: 'custbody_xxns_numerodilotto',
                                value: updatedWoNumber
                            });

                            log.debug({
                                title: 'Campo personalizzato aggiornato',
                                details: 'Valore copiato: ' + updatedWoNumber
                            });

                            workOrder.save();
                        }
                        // Gestisci il caso custitem_xxns_autogeneratednumber = 3
                        else if (autoGeneratedNumberValue === '3') {
                            workOrder.setValue({
                                fieldId: 'custbody_xxns_numerodilotto',
                                value: ''
                            });

                            workOrder.save();

                            // Solo in caso di creazione, procedi con la generazione dei numeri seriali
                            if (context.type === context.UserEventType.CREATE) {
                                // Ottieni la quantità del work order
                                var quantity = workOrder.getValue({
                                    fieldId: 'quantity'
                                });

                                // Ottieni l'ID e la data del work order
                                var workOrderId = workOrder.id;
                                var workOrderDate = workOrder.getValue({
                                    fieldId: 'trandate'
                                });

                                // Ottieni l'anno del work order
                                var workOrderYear = new Date(workOrderDate).getFullYear();

                                log.debug({
                                    title: 'Creazione numeri seriali (solo in CREATE)',
                                    details: 'Work Order ID: ' + workOrderId + ', Quantità: ' + quantity + ', Sequenza: ' + sequenzaValue + ', Anno: ' + workOrderYear
                                });

                                // Ottieni il prossimo numero seriale (indipendentemente dall'anno)
                                var nextSerialNumber = getNextSerialNumber(sequenzaValue);

                                // Crea i record dei numeri seriali
                                for (var i = 0; i < quantity; i++) {
                                    var serialNumberRecord = record.create({
                                        type: 'customrecordxxns_serial_number_interface',
                                        isDynamic: true
                                    });

                                    serialNumberRecord.setValue({
                                        fieldId: 'custrecord_xxns_sn_work_order_number',
                                        value: workOrderId
                                    });

                                    serialNumberRecord.setValue({
                                        fieldId: 'custrecord_xxns_sn_data_work_order',
                                        value: workOrderDate
                                    });

                                    serialNumberRecord.setValue({
                                        fieldId: 'custrecord_xxns_sn_sequenza',
                                        value: sequenzaValue
                                    });
                                    var serialNumberFormatted
                                    // Formatta il numero seriale come richiesto: categoria + numero a 3 cifre + anno corrente
                                    if (sequenzaValue == 1) {
                                        serialNumberFormatted =
                                            String(nextSerialNumber + i).padStart(3, '0') +
                                            "-" + workOrderYear;
                                    } else {
                                        serialNumberFormatted = sequenzaText +
                                            String(nextSerialNumber + i).padStart(3, '0') +
                                            "-" + workOrderYear;
                                    }

                                    serialNumberRecord.setValue({
                                        fieldId: 'custrecord_xxns_sn_numero_seriale',
                                        value: serialNumberFormatted
                                    });

                                    serialNumberRecord.setValue({
                                        fieldId: 'name',
                                        value: serialNumberFormatted
                                    });

                                    var recordId = serialNumberRecord.save();

                                    log.debug({
                                        title: 'Record numero seriale creato',
                                        details: 'ID: ' + recordId + ', Numero seriale: ' + serialNumberFormatted
                                    });
                                }
                            }
                        }
                        else {
                            // Se autoGeneratedNumber NON è 2 o 3, svuota il campo personalizzato
                            workOrder.setValue({
                                fieldId: 'custbody_xxns_numerodilotto',
                                value: ''
                            });

                            log.debug({
                                title: 'Campo personalizzato svuotato',
                                details: 'autoGeneratedNumber non è 2 o 3 per l\'articolo assembly ' + assemblyItemId
                            });

                            workOrder.save();
                        }
                    } else {
                        // Se l'articolo non viene trovato, svuota comunque il campo personalizzato
                        workOrder.setValue({
                            fieldId: 'custbody_xxns_numerodilotto',
                            value: ''
                        });

                        log.debug({
                            title: 'Articolo non trovato',
                            details: 'L\'articolo assembly con ID ' + assemblyItemId + ' non è stato trovato'
                        });

                        workOrder.save();
                    }
                }
            }
        } catch (e) {
            log.error({
                title: 'Errore durante l\'elaborazione afterSubmit',
                details: e.toString()
            });
        }
    }

    return {
        // beforeSubmit: beforeSubmit,
        afterSubmit: afterSubmit
    };
});