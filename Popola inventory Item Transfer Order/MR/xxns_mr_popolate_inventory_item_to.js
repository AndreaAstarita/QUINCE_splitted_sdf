/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/record', 'N/runtime', 'N/search', 'N/task', './SS_MODULE_V4'],
    /**
 * @param{log} log
 * @param{record} record
 * @param{runtime} runtime
 * @param{search} search
 */
    (log, record, runtime, search, task, ss_module) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */

        const getInputData = (inputContext) => {
            var scriptObj = runtime.getCurrentScript();
            var internal_id_to = JSON.parse(scriptObj.getParameter({
                name: "custscript_xxns_internal_id_to"
            }));
            log.debug("internal_id_to", internal_id_to)

            var savedSearch = search.load({
                id: 'customsearch_xxns_popolate_inven_details',
            })
            var arrinventorydetail = ss_module.ssResults('customsearch_xxns_popolate_inven_details', []);
            return arrinventorydetail;
        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialixed errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        //per goni linea d'ordine e linea di fattura associata, estraiamo tutti i dati necessari
        const map = (mapContext) => {
            try {
                var rec = JSON.parse(mapContext.value);
                log.debug("rec", rec);

                var internal_id = rec[0].value[0].value;
                log.debug("internal_id", internal_id);
                var line_id = rec[1].value;
                log.debug("line_id", line_id);
                var item = rec[2].value[0].value;
                log.debug("item", item);
                var quantityRequired = parseFloat(rec[3].value);
                log.debug("quantityRequired", quantityRequired);
                var date = rec[4].value;
                log.debug("date", date);
                var location = rec[5].value[0].value;
                log.debug("location", location);

                var inventorydetailSearchObj = search.create({
                    type: "inventorydetail",
                    filters: [
                        ["expirationdate", "isnotempty", ""],
                        "AND",
                        ["status", "anyof", "1"],
                        "AND",
                        ["inventorynumber.quantityavailable", "greaterthan", "0"],
                        "AND",
                        ["transaction.type", "anyof", "ItemRcpt"],
                        "AND",
                        ["location", "anyof", location],
                        "AND",
                        ["item", "anyof", item]
                    ],
                    columns: [
                        search.createColumn({
                            name: "internalid",
                            join: "inventoryNumber",
                            label: "Internal ID"
                        }),
                        search.createColumn({
                            name: "expirationdate",
                            join: "inventoryNumber",
                            label: "Expiration Date",
                            sort: search.Sort.ASC
                        }),
                        search.createColumn({
                            name: "quantityavailable",
                            join: "inventoryNumber",
                            label: "Available"
                        }),
                    ]
                });

                var resultSet = inventorydetailSearchObj.run();
                var inventoryDetails = resultSet.getRange({ start: 0, end: 1000 });
                log.debug("resultSet", resultSet)
                log.debug("inventoryDetails", inventoryDetails)

                // if (inventoryDetails.length === 0) {
                //     log.debug("No inventory details found for item: " + item);
                //     return;
                // }

                var totalQuantity = 0;

                var rectransferorder = record.load({
                    type: "transferorder",
                    id: internal_id,
                    isDynamic: true
                });

                var line_select = rectransferorder.selectLine({
                    sublistId: 'item',
                    line: line_id - 1
                });
                log.debug("line_id", line_id)
                log.debug("line_select", line_select)

                // Controlla se l'articolo supporta i dettagli di inventario
                // if (!rectransferorder.getCurrentSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail' })) {
                //     log.debug("Inventory detail not supported for item: " + item);
                //     return;
                // }

                var inventoryDetailSubrecord = rectransferorder.getCurrentSublistSubrecord({
                    sublistId: 'item',
                    fieldId: 'inventorydetail',
                });
                log.debug("inventoryDetailSubrecord", inventoryDetailSubrecord)

                inventoryDetailSubrecord.selectNewLine({
                    sublistId: 'inventoryassignment'
                });

                inventoryDetailSubrecord.setCurrentSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'issueinventorynumber',
                    value: 211
                });

                inventoryDetailSubrecord.setCurrentSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'quantity',
                    value: 1
                });

                inventoryDetailSubrecord.commitLine({
                    sublistId: 'inventoryassignment'
                });

                //     inventoryDetailSubrecord.setCurrentSublistValue({
                //         sublistId: 'inventoryassignment',
                //         fieldId: 'quantity',
                //         value: quantityToUse
                //     });

                // // Cancella tutte le righe esistenti nel subrecord inventorydetail
                // var lineCount = inventoryDetailSubrecord.getLineCount({ sublistId: 'inventoryassignment' });
                // log.debug("lineCount",lineCount)
                // for (var j = lineCount - 1; j >= 0; j--) {
                //     inventoryDetailSubrecord.removeLine({
                //         sublistId: 'inventoryassignment',
                //         line: j
                //     });
                // }

                // for (var i = 0; i < inventoryDetails.length && totalQuantity < quantityRequired; i++) {
                //     var invDetail = inventoryDetails[i];
                //     var invDetailId = invDetail.getValue({ name: "internalid" });
                //     var invDetailQuantity = parseFloat(invDetail.getValue({ name: "quantity" }));

                //     log.debug("invDetailId", invDetailId);
                //     log.debug("invDetailQuantity", invDetailQuantity);

                //     var quantityToUse = Math.min(invDetailQuantity, quantityRequired - totalQuantity);

                //     inventoryDetailSubrecord.selectNewLine({
                //         sublistId: 'inventoryassignment'
                //     });

                //     inventoryDetailSubrecord.setCurrentSublistValue({
                //         sublistId: 'inventoryassignment',
                //         fieldId: 'issueinventorynumber',
                //         value: invDetailId
                //     });

                //     inventoryDetailSubrecord.setCurrentSublistValue({
                //         sublistId: 'inventoryassignment',
                //         fieldId: 'quantity',
                //         value: quantityToUse
                //     });

                //     inventoryDetailSubrecord.commitLine({
                //         sublistId: 'inventoryassignment'
                //     });

                //     totalQuantity += quantityToUse;

                //     log.debug("totalQuantity", totalQuantity);
                // }

                rectransferorder.commitLine({
                    sublistId: 'item'
                });

                // var idtransferorder = rectransferorder.save({
                //     enableSourcing: true,
                //     ignoreMandatoryFields: true
                // });

                log.debug("Transfer Order updated: ", idtransferorder);
            } catch (e) {
                log.debug(e.title, e.message);
            }
        };




        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialixed errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => { }


        /**
         * Defines the function that is executed when the summarixe entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialixed keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summary) => {
            log.debug('Summary Time', 'Total Seconds: ' + summary.seconds);
            log.debug('Summary Usage', 'Total Usage: ' + summary.usage);
            log.debug('Summary Yields', 'Total Yields: ' + summary.yields);

            log.debug('Input Summary: ', JSON.stringify(summary.inputSummary));
            log.debug('Map Summary: ', JSON.stringify(summary.mapSummary));
            log.debug('Reduce Summary: ', JSON.stringify(summary.reduceSummary));

            //Grab Map errors
            summary.mapSummary.errors.iterator().each(function (key, value) {
                log.error(key, 'ERROR String: ' + value);
                return true;
            });
        }

        return { getInputData, map, reduce, summarize }

    });
